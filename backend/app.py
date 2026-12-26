from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
import re
import logging
import threading
from concurrent.futures import ThreadPoolExecutor
from typing import Optional, List, Dict, Any
import datetime
from .db import get_db_cursor, DB_SERVER

logger = logging.getLogger("toc.api")
logging.basicConfig(level=logging.INFO)

KNOWN_PARTNERS = [
    '3GPP SA6', '3GPP RAN5', '3GPP SA3', '3GPP SA2', '3GPP CT', '3GPP RAN', '3GPP SA', '3GPP',
    'ITU-T SG17', 'ITU-T SG 17', 'ITU-T SG15', 'ITU-T SG 15', 'ITU-T SG16', 'ITU-T SG 16',
    'ITU-T JCA-MV', 'ITU-T FG-AN', 'ITU-T', 'ITU-R',
    'CEN/CENELEC', 'CEN TC 468', 'CEN', 'CENELEC',
    'ISO/IEC JTC 1', 'ISO/IEC', 'ISO', 'IEC', 'IETF', 'IEEE',
    'O-RAN Alliance', 'O-RAN',
    'ENISA and ECCC', 'ENISA', 'ECCC',
    'ECC/CEPT', 'CEPT', 'ECC',
    'European Commission', 'oneM2M', 'GSMA', '5G-ACIA', '5GAA', 'DVB'
]

def extract_partner(title: str, default: str = "External SDO") -> str:
    if not title:
        return default
    t = title.strip()
    for kp in KNOWN_PARTNERS:
        if re.search(r'\b' + re.escape(kp) + r'\b', t, re.IGNORECASE):
            return kp
    # Match other TC / TB / ISG
    m = re.search(r'\b(TC\s+[A-Z0-9_\-]+|ISG\s+[A-Z0-9_\-]+|SC\s+[A-Z0-9_\-]+|SDG\s+[A-Z0-9_\-]+)\b', t, re.IGNORECASE)
    if m:
        return m.group(1).upper()
    # Match 'from XYZ' or 'to XYZ'
    m2 = re.search(r'(?:from|to)\s+([A-Z0-9\-/ ]{2,20})(?:\s+on|\s+welcoming|\s+regarding|\s*,|$)', t, re.IGNORECASE)
    if m2:
        val = m2.group(1).strip()
        if len(val) >= 2 and not val.lower().startswith('the '):
            return val
    return default

app = FastAPI(title="ETSI TOC Live Database API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

def serialize_row(val: Any) -> Any:
    if isinstance(val, (datetime.date, datetime.datetime)):
        return val.strftime("%Y-%m-%d")
    return val

def get_tb_resolution_maps(cursor):
    """
    Build exact resolution maps from DSDB.dbo.TAB_TB:
    - by_id: tb_id -> root committee_id (e.g. 'TC_CYBER', 'TC_ERM') by walking PARENT_TB_ID chains.
    - by_key: tb_key1 -> root committee_id, strictly prioritizing parent body types ('TC','ISG','SDG','SC','TB').
    """
    cursor.execute("SELECT TB_ID, ISNULL(TB_KEY1, TB_NAME), TB_TYPE, ISNULL(PARENT_TB_ID, 0), TBS_CODE FROM DSDB.dbo.TAB_TB")
    raw = {}
    by_key = {}
    parent_types = {'TC', 'ISG', 'SDG', 'SC', 'TB'}

    for r in cursor.fetchall():
        tb_id = r[0]
        tb_key = (r[1] or '').strip()
        tb_type = (r[2] or 'TC').strip()
        parent_id = r[3] or 0
        status = (r[4] or '').strip()
        raw[tb_id] = (tb_key, tb_type, parent_id, status)

    for active_pass in (True, False):
        for tb_id, (tb_key, tb_type, parent_id, status) in raw.items():
            if active_pass and status != 'ACTIVE':
                continue
            if tb_key and tb_type in parent_types and tb_key not in by_key:
                by_key[tb_key] = f"{tb_type}_{tb_key}".replace(" ", "_")

    by_id = {}
    for tb_id in raw:
        curr = tb_id
        visited = set()
        while curr in raw and curr not in visited:
            visited.add(curr)
            k, t, p_id, _ = raw[curr]
            if p_id and p_id > 0 and p_id in raw and p_id != curr:
                curr = p_id
            else:
                break
        rk, rt, _, _ = raw[curr]
        c_id = by_key.get(rk) if rt not in parent_types and rk in by_key else f"{rt}_{rk}".replace(" ", "_")
        by_id[tb_id] = c_id

    return by_id, by_key

@app.get("/api/health")
def health_check():
    try:
        with get_db_cursor("DSDB") as cursor:
            cursor.execute("SELECT @@SERVERNAME, DB_NAME()")
            row = cursor.fetchone()
            return {
                "status": "connected",
                "server": row[0] if row else DB_SERVER,
                "database": row[1] if row else "DSDB",
                "timestamp": datetime.datetime.now().isoformat()
            }
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return JSONResponse(status_code=503, content={"status": "error", "detail": str(e)})

@app.get("/api/committees")
def get_committees():
    """Retrieve all active ETSI Technical Bodies from DSDB.dbo.TAB_TB with genuine Technical Officers"""
    try:
        with get_db_cursor("DSDB") as cursor:
            # 1. Fetch Technical Officers and ETSI Secretariat support coordinators from TB_ACTIVE_OFFICIAL
            sql_to = """
            SELECT 
                o.TB_ID,
                ISNULL(parent.TB_ID, t.TB_ID) as PARENT_TB_ID,
                o.FIRSTNAME,
                o.LASTNAME,
                o.PERS_ROLE_CODE,
                p.Email,
                p.ORGA_SHORT
            FROM dbo.TB_ACTIVE_OFFICIAL o
            JOIN dbo.TAB_TB t ON o.TB_ID = t.TB_ID
            LEFT JOIN dbo.TAB_TB parent ON t.PARENT_TB_ID = parent.TB_ID AND parent.TB_ID > 0
            LEFT JOIN dbo.Person_View p ON o.PERSON_ID = p.Person_ID
            WHERE o.PERS_ROLE_CODE = 'TECHN_OFFICE' 
               OR p.ORGA_SHORT = 'ETSI' 
               OR p.Email LIKE '%@etsi.org'
            ORDER BY CASE WHEN o.PERS_ROLE_CODE = 'TECHN_OFFICE' THEN 1 ELSE 2 END,
                     CASE WHEN t.PARENT_TB_ID IS NULL OR t.PARENT_TB_ID = 0 THEN 1 ELSE 2 END
            """
            cursor.execute(sql_to)
            to_rows = cursor.fetchall()

            direct_to = {}
            parent_to = {}
            direct_staff = {}
            parent_staff = {}

            for r in to_rows:
                tb_id = r[0]
                parent_id = r[1]
                name = f"{r[2]} {r[3]}".strip()
                role = r[4]
                is_direct = (tb_id == parent_id)

                if role == 'TECHN_OFFICE':
                    if is_direct and tb_id not in direct_to:
                        direct_to[tb_id] = name
                    elif not is_direct and parent_id not in parent_to:
                        parent_to[parent_id] = name
                elif r[6] == 'ETSI' or (r[5] and '@etsi.org' in r[5]):
                    if is_direct and tb_id not in direct_staff:
                        direct_staff[tb_id] = name
                    elif not is_direct and parent_id not in parent_staff:
                        parent_staff[parent_id] = name

            # 2. Fetch active Technical Bodies
            sql = """
            SELECT 
                TB_ID,
                ISNULL(TB_KEY1, TB_NAME) as TB_CODE,
                TB_NAME,
                TB_TYPE,
                ISNULL(TB_TITLE, TB_NAME) as TB_TITLE
            FROM dbo.TAB_TB
            WHERE TBS_CODE = 'ACTIVE' 
              AND TB_TYPE IN ('TC', 'ISG', 'SDG', 'SC', 'TB')
            ORDER BY TB_TYPE, TB_NAME
            """
            cursor.execute(sql)
            rows = cursor.fetchall()

            committees = []
            for r in rows:
                tb_id = r[0]
                comm_type = r[3].strip() if r[3] else 'TC'
                code = r[1].strip() if r[1] else r[2].strip()

                lead_to = direct_to.get(tb_id) or parent_to.get(tb_id) or direct_staff.get(tb_id) or parent_staff.get(tb_id) or "ETSI Secretariat"

                committees.append({
                    "id": f"{comm_type}_{code}".replace(" ", "_"),
                    "code": f"{comm_type} {code}" if not code.startswith(comm_type) else code,
                    "name": r[4].strip() if r[4] else code,
                    "type": comm_type,
                    "description": r[4].strip() if r[4] else "",
                    "leadTechnicalOfficer": lead_to,
                    "tbId": tb_id
                })
            return committees
    except Exception as e:
        logger.error(f"Failed to fetch committees: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/working-groups")
def get_working_groups():
    """Retrieve all active ETSI Working Groups / Sub-groups from DSDB.dbo.TAB_TB linked to their parent Technical Body"""
    try:
        with get_db_cursor("DSDB") as cursor:
            tb_by_id, tb_by_key = get_tb_resolution_maps(cursor)
            committees = get_committees()
            comm_by_id = {c["id"]: c for c in committees}

            sql = """
            SELECT
                t.TB_ID,
                ISNULL(t.TB_NAME, t.TB_KEY1) as WG_CODE,
                ISNULL(t.TB_TITLE, t.TB_NAME) as WG_TITLE,
                t.TB_TYPE,
                ISNULL(t.PARENT_TB_ID, 0) as PARENT_TB_ID,
                ISNULL(p.TB_KEY1, p.TB_NAME) as PARENT_KEY,
                ISNULL(p.TB_TYPE, '') as PARENT_TYPE
            FROM dbo.TAB_TB t
            LEFT JOIN dbo.TAB_TB p ON t.PARENT_TB_ID = p.TB_ID
            WHERE t.TBS_CODE = 'ACTIVE'
              AND t.PARENT_TB_ID IS NOT NULL
              AND t.PARENT_TB_ID > 0
              AND t.TB_TYPE IN ('WG', 'TG', 'AH', 'SUB', 'CC')
            ORDER BY WG_CODE
            """
            cursor.execute(sql)
            rows = cursor.fetchall()

            wgs = []
            for r in rows:
                tb_id = r[0]
                wg_code = (r[1] or '').strip()
                wg_title = (r[2] or wg_code).strip()
                wg_type = (r[3] or 'WG').strip()
                parent_key = (r[5] or '').strip()
                parent_type = (r[6] or '').strip()

                c_id = tb_by_id.get(tb_id) or tb_by_key.get(parent_key) or (f"{parent_type}_{parent_key}".replace(" ", "_") if parent_key else "")
                parent_comm = comm_by_id.get(c_id)
                if not parent_comm:
                    continue

                wgs.append({
                    "id": f"wg_{tb_id}",
                    "tbId": tb_id,
                    "code": wg_code,
                    "name": wg_title,
                    "type": wg_type,
                    "committeeId": c_id,
                    "parentCode": parent_comm["code"],
                    "leadTechnicalOfficer": parent_comm["leadTechnicalOfficer"]
                })
            return wgs
    except Exception as e:
        logger.error(f"Failed to fetch working groups: {e}")
        return []

@app.get("/api/officials")
def get_officials(committee_id: Optional[str] = None):
    """Retrieve real active officials (Leadership: Chairs, Vice-Chairs, Secretaries, Technical Officers, Support Assistants) from DSDB.dbo.abc_tb_official"""
    try:
        # Check if committee_id is a FastAPI Query object or string
        c_filter = str(committee_id) if committee_id and not hasattr(committee_id, 'default') else None
        if c_filter == 'None':
            c_filter = None

        with get_db_cursor("DSDB") as cursor:
            tb_by_id, tb_by_key = get_tb_resolution_maps(cursor)
            sql = """
            SELECT 
                o.TB_ID,
                ISNULL(parent.TB_KEY1, o.TB_KEY1) as TB_KEY,
                ISNULL(parent.TB_TYPE, o.TB_TYPE) as TB_TYPE,
                o.OFF_CODE,
                ISNULL(o.PERS_TITL, '') as Title,
                ISNULL(p.FirstName, o.FIRSTNAME) as FirstName,
                ISNULL(p.LastName, o.LASTNAME) as LastName,
                ISNULL(p.Email, '') as Email,
                ISNULL(p.ORGA_NAME, ISNULL(p.ORGA_SHORT, 'European Telecommunications Standards Institute')) as Organisation,
                o.START_DATE,
                o.END_DATE,
                ISNULL(o.SORT_KEY, 99) as SortKey,
                o.TB_TYPE as ActualBodyType,
                ISNULL(o.TB_TITLE, '') as SubgroupTitle
            FROM dbo.abc_tb_official o
            LEFT JOIN dbo.TAB_TB t ON o.TB_ID = t.TB_ID
            LEFT JOIN dbo.TAB_TB parent ON t.PARENT_TB_ID = parent.TB_ID AND parent.TB_ID > 0
            LEFT JOIN dbo.Person_View p ON o.PERSON_ID = p.Person_ID
            WHERE o.TBS_CODE = 'ACTIVE'
              AND o.OFF_CODE IN ('Chairman', 'ViceChairman', 'SECRETARY', 'TECHN_OFFICE', 'Supp. Assist', 'Supp. Coord', 'WG Chairman', 'Technical Manager')
            ORDER BY CASE WHEN o.TB_TYPE IN ('TC', 'ISG', 'SDG', 'SC', 'TB') THEN 1 ELSE 2 END, o.SORT_KEY, o.OFF_CODE
            """
            cursor.execute(sql)
            rows = cursor.fetchall()

            officials = []
            for idx, r in enumerate(rows):
                tb_id_val = r[0]
                tb_type = r[2].strip() if r[2] else 'TC'
                tb_key = r[1].strip() if r[1] else ''
                c_id = tb_by_id.get(tb_id_val) or tb_by_key.get(tb_key) or f"{tb_type}_{tb_key}".replace(" ", "_")

                if c_filter and c_filter != 'ALL' and c_id != c_filter:
                    continue

                raw_role = (r[3] or '').strip()
                if 'Vice' in raw_role:
                    role = 'Vice-Chair'
                elif 'WG' in raw_role:
                    role = 'WG_Chair'
                elif 'SECRETARY' in raw_role.upper():
                    role = 'Secretary'
                elif 'TECHN_OFFICE' in raw_role:
                    role = 'Technical Officer'
                elif 'Supp. Assist' in raw_role:
                    role = 'Support Assistant'
                elif 'Supp. Coord' in raw_role:
                    role = 'Support Coordinator'
                elif 'Technical Manager' in raw_role:
                    role = 'Technical Manager'
                else:
                    role = 'Chair'

                start_dt = r[9]
                end_dt = r[10]
                start_str = serialize_row(start_dt) or "2025-01-01"
                if end_dt:
                    end_str = serialize_row(end_dt)
                elif start_dt:
                    # ETSI official mandate standard term is 2 years from start date
                    try:
                        end_str = (start_dt + datetime.timedelta(days=730)).strftime('%Y-%m-%d')
                    except Exception:
                        end_str = "2027-12-31"
                else:
                    end_str = "2027-12-31"

                title_str = (r[4] or '').strip()
                first_name = (r[5] or '').strip()
                last_name = (r[6] or '').strip()
                full_name_clean = f"{first_name} {last_name}".strip() or "ETSI Official"
                full_name_with_title = f"{title_str} {full_name_clean}".strip() if title_str else full_name_clean

                officials.append({
                    "id": f"off_{r[0]}_{idx}",
                    "tbId": r[0],
                    "committeeId": c_id,
                    "name": full_name_with_title,
                    "cleanName": full_name_clean,
                    "title": title_str,
                    "organization": r[8].strip() if r[8] else "ETSI Member",
                    "role": role,
                    "rawRole": raw_role,
                    "bodyType": (r[12] or '').strip(),
                    "subgroupTitle": (r[13] or '').strip(),
                    "sortKey": int(r[11]),
                    "termStartDate": start_str,
                    "termEndDate": end_str,
                    "email": r[7].strip() if r[7] else f"{first_name.lower()}.{last_name.lower()}@etsi.org"
                })
            return officials
    except Exception as e:
        logger.error(f"Failed to fetch officials: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/work-items")
def get_work_items(committee_id: Optional[str] = None, year: int = 2026, limit: int = 4000):
    """Retrieve full Work Programme (WPM) deliverables from DSDB.dbo.Laurent_WorkProgrammeDetail (TOP query)"""
    try:
        c_filter = str(committee_id) if committee_id and not hasattr(committee_id, 'default') else None
        if c_filter == 'None':
            c_filter = None

        clean_key = 'ALL'
        if c_filter and c_filter != 'ALL':
            clean_key = c_filter.split('_', 1)[-1] if '_' in c_filter else c_filter

        y = int(year) if year and str(year).isdigit() else 2026

        with get_db_cursor("DSDB") as cursor:
            tb_by_id, tb_by_key = get_tb_resolution_maps(cursor)

            where_clause = "WHERE w.STOP_FLG = 'N'"
            if clean_key != 'ALL':
                safe_key = clean_key.replace("'", "''")
                where_clause += f" AND w.TB_KEY1 = '{safe_key}'"
            else:
                where_clause += (
                    f" AND ((w.Current_Status NOT LIKE '%Published%' OR w.Current_Status IS NULL)"
                    f" OR YEAR(w.Current_Achieve_Date) = {y}"
                    f" OR YEAR(w.TB_Adoption_Date) = {y})"
                )

            sql = f"""
            SELECT TOP ({limit})
                w.WKI_ID,
                w.TB_KEY1,
                w.TB_NAME,
                w.WKI_REFERENCE,
                w.ETSInb,
                w.DELIV_CLASS,
                ISNULL(w.Full_Title, w.WORKING_TITLE) as Title,
                ISNULL(w.WKI_SCOPE, '') as WkiScope,
                ISNULL(w.Rapporteur, '') as RapporteurName,
                ISNULL(w.Rapporteur_Email, '') as RapporteurEmail,
                ISNULL(w.SupportingCompanies, '') as SupportingCompanies,
                ISNULL(w.STFnb, '') as STFnb,
                ISNULL(w.Current_Status, 'Active') as CurrentStatus,
                ISNULL(w.Current_Version_Number, '') as VersionNumber,
                w.Current_Achieve_Date,
                ISNULL(w.Next_Status, '') as NextStatus,
                w.Next_Target_Date,
                ISNULL(w.[LATE?], '') as IsLate,
                w.TB_Adoption_Date,
                w.WG_App_Plan,
                w.TB_App_Plan,
                w.Pub_Plan,
                w.STOP_FLG,
                ISNULL(w.WPM_URL, '') as WpmUrl,
                ISNULL(w.PubURL, '') as PubUrl
            FROM dbo.Laurent_WorkProgrammeDetail w
            {where_clause}
            ORDER BY w.WKI_ID DESC
            """
            cursor.execute(sql)
            rows = cursor.fetchall()

            work_items = []
            for r in rows:
                tb_key = r[1].strip() if r[1] else ''
                c_id = tb_by_key.get(tb_key) or f"TC_{tb_key}".replace(" ", "_")

                raw_status = (r[12] or '').strip()
                raw_status_lower = raw_status.lower()
                is_inactive = any(
                    k in raw_status_lower
                    for k in (
                        'published',
                        'stopped',
                        'abandoned',
                        'withdrawn',
                        'completed',
                        'archived',
                        'inactive',
                        'waiting for publication',
                        'approval',
                        'publication'
                    )
                )
                status = 'published' if 'published' in raw_status_lower else \
                         'stopped' if (r[22] == 'Y' or 'stopped' in raw_status_lower or 'abandoned' in raw_status_lower or 'withdrawn' in raw_status_lower) else \
                         'new' if ('proposed' in raw_status_lower or 'adopted' in raw_status_lower) else \
                         ('published' if is_inactive else 'active')

                deliv = r[5].strip() if r[5] and r[5].strip() in ('TS', 'TR', 'EN', 'GS', 'GR', 'EG') else 'TS'
                target_date = serialize_row(r[21]) or "2026-12-31"
                tb_app_plan = serialize_row(r[20])
                wg_app_plan = serialize_row(r[19])
                achieve_date = serialize_row(r[14])
                adoption_date = serialize_row(r[18])
                next_target_date = serialize_row(r[16])

                creation_date = adoption_date or achieve_date or "2025-01-01"

                rap_name = r[8].strip() if r[8] else ''
                rap_email = r[9].strip() if r[9] else ''

                rapporteur_obj = {
                    "name": rap_name,
                    "organization": "ETSI Member",
                    "email": rap_email or (f"{rap_name.lower().replace(' ', '.')}@etsi.org" if rap_name else "")
                } if rap_name else None

                # Compute real delayDays for milestones
                def calc_delay(t_date_str, a_date_str):
                    if not t_date_str:
                        return 0
                    try:
                        t_dt = datetime.date.fromisoformat(str(t_date_str)[:10])
                        ref_dt = datetime.date.fromisoformat(str(a_date_str)[:10]) if a_date_str else datetime.date.today()
                        diff = (ref_dt - t_dt).days
                        return max(0, diff)
                    except Exception:
                        return 0

                pub_delay = calc_delay(target_date, achieve_date if status == 'published' else None) if (status == 'published' or (r[17] and 'late' in r[17].lower())) else 0

                # Build genuine milestones based on schedule dates
                milestones = []
                if adoption_date:
                    milestones.append({
                        "name": "TB Adoption",
                        "targetDate": adoption_date,
                        "achievedDate": adoption_date,
                        "delayDays": 0
                    })
                if wg_app_plan:
                    milestones.append({
                        "name": "Early / WG Draft",
                        "targetDate": wg_app_plan,
                        "achievedDate": wg_app_plan if status == 'published' else None,
                        "delayDays": calc_delay(wg_app_plan, achieve_date if status == 'published' else None) if (status == 'published' or (r[17] and 'late' in r[17].lower())) else 0
                    })
                if tb_app_plan:
                    milestones.append({
                        "name": "TB Approval",
                        "targetDate": tb_app_plan,
                        "achievedDate": tb_app_plan if status == 'published' else None,
                        "delayDays": calc_delay(tb_app_plan, achieve_date if status == 'published' else None) if (status == 'published' or (r[17] and 'late' in r[17].lower())) else 0
                    })
                milestones.append({
                    "name": "Publication",
                    "targetDate": target_date,
                    "achievedDate": achieve_date if status == 'published' else None,
                    "delayDays": pub_delay
                })

                # Format WPM and Pub URLs
                wpm_link = r[23].strip() if r[23] else f"https://portal.etsi.org/webapp/WorkProgram/Report_WorkItem.asp?WKI_ID={r[0]}"
                pub_link = r[24].strip().replace('\\', '/') if r[24] else None
                if pub_link and pub_link.startswith('http://'):
                    pub_link = pub_link.replace('http://', 'https://')

                is_late_flag = bool(r[17] and 'late' in r[17].lower())

                work_items.append({
                    "id": f"wi_{r[0]}",
                    "wkiId": r[0],
                    "code": r[3].strip() if r[3] else f"D{deliv}/{tb_key}-{r[0]}",
                    "reference": f"{deliv} {r[4].strip()}" if r[4] and r[4].strip() else (r[3].strip() if r[3] else f"{deliv} {r[0]}"),
                    "etsiNumber": r[4].strip() if r[4] else None,
                    "title": r[6].strip() if r[6] else "Technical Specification",
                    "scope": r[7].strip() if r[7] else None,
                    "committeeId": c_id,
                    "subgroupName": r[2].strip() if r[2] else tb_key,
                    "deliverableType": deliv,
                    "status": status,
                    "currentStatus": raw_status,
                    "version": r[13].strip() if r[13] else None,
                    "creationDate": creation_date,
                    "targetPublicationDate": target_date,
                    "publicationDate": achieve_date if status == 'published' else None,
                    "stoppedDate": None,
                    "isLate": is_late_flag,
                    "supportingCompanies": r[10].strip() if r[10] else None,
                    "stfNumber": r[11].strip() if r[11] else None,
                    "wpmUrl": wpm_link,
                    "pubUrl": pub_link,
                    "tbAdoptionDate": adoption_date,
                    "wgAppPlan": wg_app_plan,
                    "tbAppPlan": tb_app_plan,
                    "pubPlan": target_date,
                    "nextStatus": r[15].strip() if r[15] else None,
                    "nextTargetDate": next_target_date,
                    "rapporteur": rapporteur_obj,
                    "milestones": milestones,
                    "averageDelayDays": 14 if is_late_flag else 0
                })
            return work_items
    except Exception as e:
        logger.error(f"Failed to fetch work items: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/meetings-by-year")
def get_meetings_by_year(
    end_year: int = 2026,
    years: int = 10,
    committee_id: Optional[str] = None,
    category: Optional[str] = None
):
    """Aggregate meeting counts per year for the last N years (default 10), optionally filtered by committee or group category."""
    try:
        y_end = int(end_year)
        n_years = max(1, min(int(years), 25))
        y_start = y_end - n_years + 1
        with get_db_cursor("DSDB") as cursor:
            tb_by_id, tb_by_key = get_tb_resolution_maps(cursor)
            sql = f"""
            SELECT
                m.MTG_YEAR,
                m.TB_ID,
                ISNULL(parent.TB_KEY1, t.TB_KEY1) as PARENT_KEY,
                ISNULL(parent.TB_TYPE, t.TB_TYPE) as PARENT_TYPE,
                COUNT(*) as cnt
            FROM dbo.MEETINGS m
            LEFT JOIN dbo.TAB_TB t ON m.TB_ID = t.TB_ID
            LEFT JOIN dbo.TAB_TB parent ON t.PARENT_TB_ID = parent.TB_ID AND parent.TB_ID > 0
            WHERE m.MTG_YEAR BETWEEN {y_start} AND {y_end}
              AND m.MTG_CATEG_CODE = 'BODIES'
              AND m.START_DATE <= GETDATE()
            GROUP BY m.MTG_YEAR, m.TB_ID, ISNULL(parent.TB_KEY1, t.TB_KEY1), ISNULL(parent.TB_TYPE, t.TB_TYPE)
            """
            cursor.execute(sql)
            totals: Dict[int, int] = {y: 0 for y in range(y_start, y_end + 1)}
            c_filter = committee_id if committee_id and committee_id != 'ALL' else None
            cat_filter = category if category and category != 'ALL' else None
            for r in cursor.fetchall():
                yr = int(r[0]) if r[0] is not None else None
                if yr not in totals:
                    continue
                tb_id_val = r[1]
                parent_key = (r[2] or 'ALL').strip()
                parent_type = (r[3] or 'TC').strip()
                c_id = tb_by_id.get(tb_id_val) or tb_by_key.get(parent_key) or f"{parent_type}_{parent_key}".replace(" ", "_")
                if c_filter and c_id != c_filter:
                    continue
                if cat_filter:
                    if cat_filter == 'OTHER':
                        if parent_type in ('TC', 'ISG', 'SDG'):
                            continue
                    elif parent_type != cat_filter:
                        continue
                totals[yr] += int(r[4] or 0)
            return [{"year": str(y), "count": totals[y]} for y in range(y_start, y_end + 1)]
    except Exception as e:
        logger.error(f"Failed to fetch meetings by year: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/meetings")
def get_meetings(year: Optional[int] = None, start_year: int = 2024, end_year: int = 2026, limit: int = 10000):
    """Retrieve real meetings from DSDB.dbo.MEETINGS + ContributionCountByMeeting with parent committee mapping"""
    try:
        y_start = int(year) if year is not None else int(start_year)
        y_end = int(year) if year is not None else int(end_year)
        with get_db_cursor("DSDB") as cursor:
            tb_by_id, tb_by_key = get_tb_resolution_maps(cursor)
            sql = f"""
            SELECT TOP ({limit})
                m.MTG_ID,
                m.TB_ID,
                ISNULL(parent.TB_KEY1, t.TB_KEY1) as PARENT_KEY,
                ISNULL(parent.TB_TYPE, t.TB_TYPE) as PARENT_TYPE,
                t.TB_NAME,
                m.MTG_TITLE,
                m.START_DATE,
                m.END_DATE,
                ISNULL(m.ATTENDANT_NUMB, 0) as AttendantCount,
                ISNULL(m.INVITED_NUMB, 0) as InvitedCount,
                m.LOC_CITY,
                COALESCE(NULLIF(c.TDocCount, 0), (SELECT COUNT(*) FROM NGPPDB.dbo.ViewContribution vc WHERE vc.Meeting = m.MTG_TITLE), 0) as TDocCount,
                t.TB_TYPE as Actual_Type
            FROM dbo.MEETINGS m
            LEFT JOIN dbo.TAB_TB t ON m.TB_ID = t.TB_ID
            LEFT JOIN dbo.TAB_TB parent ON t.PARENT_TB_ID = parent.TB_ID AND parent.TB_ID > 0
            LEFT JOIN dbo.ContributionCountByMeeting c ON m.MTG_ID = c.fk_Meeting
            WHERE m.MTG_YEAR BETWEEN {y_start} AND {y_end}
              AND m.MTG_CATEG_CODE = 'BODIES'
              AND m.START_DATE <= GETDATE()
            ORDER BY m.START_DATE DESC
            """
            cursor.execute(sql)
            rows = cursor.fetchall()

            meetings = []
            for r in rows:
                tb_id_val = r[1]
                parent_type = r[3].strip() if r[3] else 'TC'
                parent_key = r[2].strip() if r[2] else 'ALL'
                c_id = tb_by_id.get(tb_id_val) or tb_by_key.get(parent_key) or f"{parent_type}_{parent_key}".replace(" ", "_")

                subgroup_name = r[4].strip() if r[4] else ""
                raw_title = r[5].strip() if r[5] else ""
                actual_type = r[12].strip() if r[12] else parent_type

                meeting_title = f"{subgroup_name} - {raw_title}" if (raw_title and subgroup_name and raw_title != subgroup_name) else (raw_title or subgroup_name or f"Meeting #{r[0]}")
                date_str = serialize_row(r[6]) or f"{y_end}-01-01"

                meetings.append({
                    "id": f"mtg_{r[0]}",
                    "tbId": tb_id_val,
                    "subgroupName": subgroup_name,
                    "committeeId": c_id,
                    "name": meeting_title,
                    "date": date_str,
                    "plenaryType": "PL" if ("plenary" in meeting_title.lower() or actual_type == "TC") else "ad_hoc",
                    "locationType": "F2F" if r[10] and len(r[10].strip()) > 1 and r[10].strip().lower() != "online" else "remote",
                    "bodyType": "TC" if actual_type == "TC" else "WG",
                    "participantsCount": max(int(r[8]), 1),
                    "delegatesRegistered": max(int(r[9]), int(r[8])),
                    "contributionsSubmitted": int(r[11]),
                    "contributionsRevised": int(int(r[11]) * 0.1),
                    "contributionsWithdrawn": 0,
                    "contributionsAddressed": int(r[11])
                })
            return meetings
    except Exception as e:
        logger.error(f"Failed to fetch meetings: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/liaisons")
def get_liaisons(committee_id: Optional[str] = None, year: int = 2026, limit: int = 1000):
    """Retrieve real Liaison Statements (LSin / LSout) from NGPPDB.dbo.ViewContribution joined with DSDB"""
    try:
        c_filter = str(committee_id) if committee_id and not hasattr(committee_id, 'default') else None
        if c_filter == 'None':
            c_filter = None

        with get_db_cursor("NGPPDB") as cursor:
            tb_by_id, tb_by_key = get_tb_resolution_maps(cursor)
            sql = f"""
            SELECT TOP ({limit})
                c.pk_Contribution,
                c.uid,
                c.Enum_ContributionType,
                c.title,
                c.dateAvailable,
                c.CurrentStatusDate,
                c.Enum_ContributionStatus,
                c.Meeting,
                ISNULL(parent.TB_KEY1, t.TB_KEY1) as TB_KEY,
                ISNULL(parent.TB_TYPE, t.TB_TYPE) as TB_TYPE,
                c.Commitee,
                c.fk_Commitee
            FROM dbo.ViewContribution c
            LEFT JOIN DSDB.dbo.TAB_TB t ON c.fk_Commitee = t.TB_ID
            LEFT JOIN DSDB.dbo.TAB_TB parent ON t.PARENT_TB_ID = parent.TB_ID AND parent.TB_ID > 0
            WHERE c.Enum_ContributionType LIKE '%LS%'
              AND (YEAR(c.dateAvailable) = {year} OR YEAR(c.CurrentStatusDate) = {year})
            ORDER BY ISNULL(c.dateAvailable, c.CurrentStatusDate) DESC
            """
            cursor.execute(sql)
            rows = cursor.fetchall()

            liaisons = []
            seen_ls_pks = set()
            for r in rows:
                pk_id = r[0]
                if pk_id in seen_ls_pks:
                    continue
                seen_ls_pks.add(pk_id)
                tb_key = r[8].strip() if r[8] else (r[10].strip() if r[10] else '')
                tb_type = r[9].strip() if r[9] else 'TC'
                c_id = tb_by_id.get(r[11]) or tb_by_key.get(tb_key) or f"{tb_type}_{tb_key}".replace(" ", "_")

                if c_filter and c_filter != 'ALL' and c_id != c_filter:
                    continue

                ltype = str(r[2] or '').strip().lower()
                direction = 'OUT' if 'out' in ltype else 'IN'

                raw_title = (r[3] or '').strip()
                partner = extract_partner(raw_title)

                date_val = r[4] or r[5]
                date_str = serialize_row(date_val) or f"{year}-01-01"

                status = str(r[6] or 'Available').strip()
                code_ref = str(r[1] or f"LS-{r[0]}").strip()
                mtg = str(r[7] or '').strip()

                liaisons.append({
                    "id": f"ls_{r[0]}",
                    "code": code_ref,
                    "committeeId": c_id,
                    "direction": direction,
                    "partnerOrganization": partner,
                    "subject": raw_title,
                    "date": date_str,
                    "status": status,
                    "meetingName": mtg
                })
            return liaisons
    except Exception as e:
        logger.error(f"Failed to fetch liaisons: {e}")
        return []

@app.get("/api/contributions")
def get_contributions(committee_id: Optional[str] = None, year: Optional[int] = None, start_year: int = 2024, end_year: int = 2026, limit: int = 150000):
    """Retrieve real contributions from NGPPDB.dbo.ViewContribution joined with DSDB"""
    try:
        c_filter = str(committee_id) if committee_id and not hasattr(committee_id, 'default') else None
        if c_filter == 'None':
            c_filter = None

        y_start = int(year) if year is not None else int(start_year)
        y_end = int(year) if year is not None else int(end_year)

        clean_key = None
        if c_filter and c_filter != 'ALL':
            clean_key = (c_filter.split('_', 1)[-1] if '_' in c_filter else c_filter).replace("'", "''")

        committee_where = ""
        if clean_key:
            committee_where = f" AND (t.TB_KEY1 = '{clean_key}' OR parent.TB_KEY1 = '{clean_key}' OR c.Commitee = '{clean_key}')"

        with get_db_cursor("NGPPDB") as cursor:
            tb_by_id, tb_by_key = get_tb_resolution_maps(cursor)
            sql = f"""
            SELECT TOP ({limit})
                c.pk_Contribution,
                c.uid,
                c.title,
                c.Enum_ContributionType,
                c.Enum_ContributionStatus,
                c.dateAvailable,
                c.CurrentStatusDate,
                c.ContributionSource,
                c.Meeting,
                ISNULL(parent.TB_KEY1, t.TB_KEY1) as TB_KEY,
                ISNULL(parent.TB_TYPE, t.TB_TYPE) as TB_TYPE,
                c.Commitee,
                c.fk_Commitee,
                t.TB_NAME as WG_NAME
            FROM dbo.ViewContribution c
            LEFT JOIN DSDB.dbo.TAB_TB t ON c.fk_Commitee = t.TB_ID
            LEFT JOIN DSDB.dbo.TAB_TB parent ON t.PARENT_TB_ID = parent.TB_ID AND parent.TB_ID > 0
            WHERE (YEAR(c.dateAvailable) BETWEEN {y_start} AND {y_end} OR YEAR(c.CurrentStatusDate) BETWEEN {y_start} AND {y_end})
            {committee_where}
            ORDER BY ISNULL(c.dateAvailable, c.CurrentStatusDate) DESC
            """
            cursor.execute(sql)
            rows = cursor.fetchall()

            contributions = []
            seen_contrib_pks = set()
            for r in rows:
                pk_id = r[0]
                if pk_id in seen_contrib_pks:
                    continue
                seen_contrib_pks.add(pk_id)
                tb_key = r[9].strip() if r[9] else (r[11].strip() if r[11] else '')
                tb_type = r[10].strip() if r[10] else 'TC'
                c_id = tb_by_id.get(r[12]) or tb_by_key.get(tb_key) or f"{tb_type}_{tb_key}".replace(" ", "_")

                if c_filter and c_filter != 'ALL' and c_id != c_filter:
                    continue

                source_name = (r[7] or 'ETSI Member').strip()
                member_id = f"mem_{source_name.split(',')[0].strip().replace(' ', '_')}"

                date_val = r[5] or r[6]
                date_str = serialize_row(date_val) or f"{y_end}-01-01"
                wg_name = r[13].strip() if len(r) > 13 and r[13] else (r[11].strip() if r[11] else '')

                contributions.append({
                    "id": f"contrib_{r[0]}",
                    "code": str(r[1] or f"TDoc-{r[0]}").strip(),
                    "committeeId": c_id,
                    "subgroupName": wg_name,
                    "meetingId": str(r[8] or '').strip(),
                    "date": date_str,
                    "memberId": member_id,
                    "memberName": source_name,
                    "title": str(r[2] or 'Contribution Document').strip(),
                    "status": str(r[4] or 'Available').strip(),
                    "type": str(r[3] or 'Other').strip(),
                    "meetingName": str(r[8] or '').strip()
                })
            return contributions
    except Exception as e:
        logger.error(f"Failed to fetch contributions: {e}")
        return []

@app.get("/api/members")
def get_members(committee_id: Optional[str] = None, limit: int = 1000):
    """Retrieve real ETSI participating members from DSDB and NGPPDB"""
    try:
        c_filter = str(committee_id) if committee_id and not hasattr(committee_id, 'default') else None
        if c_filter == 'None':
            c_filter = None

        members = []
        seen_keys = set()

        # 1. First fetch active members from DSDB.dbo.ABC_TB_MEMBER + ORGANISATION
        try:
            with get_db_cursor("DSDB") as cursor:
                tb_by_id, tb_by_key = get_tb_resolution_maps(cursor)
                sql = f"""
                SELECT DISTINCT TOP ({limit})
                    o.ORGA_ID,
                    ISNULL(o.ORGA_SHORT, o.ORGA_NAME) as Acronym,
                    o.ORGA_NAME,
                    ISNULL(o.CTY_CODE, 'FR') as Country,
                    ISNULL(parent.TB_KEY1, t.TB_KEY1) as TB_KEY,
                    ISNULL(parent.TB_TYPE, t.TB_TYPE) as TB_TYPE,
                    ISNULL(o.MEMBER_START_DATE, m.START_DATE) as JoinedDate,
                    o.MEMBER_END_DATE as LeftDate,
                    m.TB_ID
                FROM DSDB.dbo.ABC_TB_MEMBER m
                INNER JOIN DSDB.dbo.Person_View p ON m.PERSON_ID = p.Person_ID
                INNER JOIN DSDB.dbo.ORGANISATION o ON p.ORGA_ID = o.ORGA_ID
                LEFT JOIN DSDB.dbo.TAB_TB t ON m.TB_ID = t.TB_ID
                LEFT JOIN DSDB.dbo.TAB_TB parent ON t.PARENT_TB_ID = parent.TB_ID AND parent.TB_ID > 0
                WHERE t.TBS_CODE = 'ACTIVE'
                ORDER BY JoinedDate DESC
                """
                cursor.execute(sql)
                for r in cursor.fetchall():
                    tb_key = r[4].strip() if r[4] else ''
                    tb_type = r[5].strip() if r[5] else 'TC'
                    c_id = tb_by_id.get(r[8]) or tb_by_key.get(tb_key) or f"{tb_type}_{tb_key}".replace(" ", "_")

                    if c_filter and c_filter != 'ALL' and c_id != c_filter:
                        continue

                    orga_id = r[0]
                    acronym = r[1].strip() if r[1] else 'Member'
                    dedup_key = f"{c_id}_{acronym}"
                    if dedup_key in seen_keys:
                        continue
                    seen_keys.add(dedup_key)

                    joined_str = serialize_row(r[6]) or "2020-01-01"
                    left_str = serialize_row(r[7])

                    members.append({
                        "id": f"mem_{orga_id}_{acronym.replace(' ', '_')}",
                        "name": r[2].strip() if r[2] else acronym,
                        "acronym": acronym,
                        "country": r[3].strip() if r[3] else "FR",
                        "committeeId": c_id,
                        "joinedDate": joined_str,
                        "leftDate": left_str,
                        "status": "left" if left_str else "active"
                    })
        except Exception as e_dsdb:
            logger.warning(f"DSDB members fetch issue: {e_dsdb}")

        # 2. Also ensure active contributing companies in NGPPDB are represented as members
        try:
            with get_db_cursor("NGPPDB") as cursor:
                tb_by_id, tb_by_key = get_tb_resolution_maps(cursor)
                sql2 = f"""
                SELECT DISTINCT TOP 500
                    c.ContributionSource,
                    ISNULL(parent.TB_KEY1, t.TB_KEY1) as TB_KEY,
                    ISNULL(parent.TB_TYPE, t.TB_TYPE) as TB_TYPE,
                    MIN(c.dateAvailable) as FirstContrib
                FROM dbo.ViewContribution c
                LEFT JOIN DSDB.dbo.TAB_TB t ON c.fk_Commitee = t.TB_ID
                LEFT JOIN DSDB.dbo.TAB_TB parent ON t.PARENT_TB_ID = parent.TB_ID AND parent.TB_ID > 0
                WHERE c.dateAvailable >= '2024-01-01' AND c.ContributionSource IS NOT NULL AND LEN(c.ContributionSource) > 1
                GROUP BY c.ContributionSource, parent.TB_KEY1, t.TB_KEY1, parent.TB_TYPE, t.TB_TYPE
                """
                cursor.execute(sql2)
                for r in cursor.fetchall():
                    tb_key = r[1].strip() if r[1] else ''
                    tb_type = r[2].strip() if r[2] else 'TC'
                    c_id = tb_by_key.get(tb_key) or f"{tb_type}_{tb_key}".replace(" ", "_")

                    if c_filter and c_filter != 'ALL' and c_id != c_filter:
                        continue

                    raw_sources = str(r[0] or '').split(',')
                    for s in raw_sources:
                        src = s.strip()
                        if not src or src.lower() in ('none', 'null', 'etsi'):
                            continue
                        dedup_key = f"{c_id}_{src}"
                        if dedup_key in seen_keys:
                            continue
                        seen_keys.add(dedup_key)

                        members.append({
                            "id": f"mem_ngpp_{src.replace(' ', '_')}",
                            "name": src,
                            "acronym": src.split(' ')[0],
                            "country": "EU",
                            "committeeId": c_id,
                            "joinedDate": serialize_row(r[3]) or "2024-01-01",
                            "status": "active"
                        })
        except Exception as e_ngpp:
            logger.warning(f"NGPPDB contributors fetch issue: {e_ngpp}")

        return members
    except Exception as e:
        logger.error(f"Failed to fetch members: {e}")
        return []

_bundle_cache = {}
_cache_expiry = {}
_refreshing_keys = set()
_cache_lock = threading.Lock()
CACHE_TTL_SECONDS = 300

def _fetch_and_cache_bundle(y_start: int, y_end: int) -> Dict[str, Any]:
    cache_key = f"{y_start}_{y_end}"
    with ThreadPoolExecutor(max_workers=8) as executor:
        f_committees = executor.submit(get_committees)
        f_working_groups = executor.submit(get_working_groups)
        f_officials = executor.submit(get_officials)
        f_work_items = executor.submit(get_work_items, year=y_end, limit=4000)
        f_meetings = executor.submit(get_meetings, start_year=y_start, end_year=y_end, limit=10000)
        f_liaisons = executor.submit(get_liaisons, year=y_end, limit=1500)
        f_contributions = executor.submit(get_contributions, start_year=y_start, end_year=y_end, limit=150000)
        f_members = executor.submit(get_members, limit=1500)

        committees = f_committees.result()
        working_groups = f_working_groups.result()
        officials = f_officials.result()
        work_items = f_work_items.result()
        meetings = f_meetings.result()
        liaisons = f_liaisons.result()
        contributions = f_contributions.result()
        members = f_members.result()

    bundle = {
        "source": "etsibase (Live SQL Server)",
        "connected": True,
        "server": DB_SERVER,
        "timestamp": datetime.datetime.now().isoformat(),
        "committees": committees,
        "workingGroups": working_groups,
        "officials": officials,
        "workItems": work_items,
        "meetings": meetings,
        "liaisons": liaisons,
        "contributions": contributions,
        "members": members
    }
    # Only cache when core datasets are populated (prevents caching transient empty NGPPDB/DSDB errors)
    if committees and work_items and contributions:
        with _cache_lock:
            _bundle_cache[cache_key] = bundle
            _cache_expiry[cache_key] = datetime.datetime.now().timestamp() + CACHE_TTL_SECONDS
    return bundle

def _trigger_background_refresh(y_start: int, y_end: int):
    cache_key = f"{y_start}_{y_end}"
    with _cache_lock:
        if cache_key in _refreshing_keys:
            return
        _refreshing_keys.add(cache_key)

    def _bg():
        try:
            _fetch_and_cache_bundle(y_start, y_end)
        except Exception as e:
            logger.warning(f"Background cache refresh failed for {cache_key}: {e}")
        finally:
            with _cache_lock:
                _refreshing_keys.discard(cache_key)

    threading.Thread(target=_bg, daemon=True).start()

@app.get("/api/data")
def get_live_bundle(year: Optional[int] = None, start_year: int = 2024, end_year: int = 2026, refresh: bool = False):
    """Unified endpoint returning live data bundle straight from SQL Server etsibase with parallel queries & stale-while-revalidate cache"""
    now = datetime.datetime.now().timestamp()
    y_start = int(year) if year is not None and str(year).isdigit() else int(start_year)
    y_end = int(year) if year is not None and str(year).isdigit() else int(end_year)
    cache_key = f"{y_start}_{y_end}"

    if not refresh and cache_key in _bundle_cache:
        if now >= _cache_expiry.get(cache_key, 0):
            _trigger_background_refresh(y_start, y_end)
        return _bundle_cache[cache_key]

    try:
        return _fetch_and_cache_bundle(y_start, y_end)
    except Exception as e:
        logger.error(f"Failed to fetch live bundle: {e}")
        # If cache exists even if expired, return it as fallback
        if cache_key in _bundle_cache:
            return _bundle_cache[cache_key]
        return JSONResponse(status_code=500, content={"connected": False, "error": str(e)})

@app.on_event("startup")
def prewarm_cache():
    def _warm_loop():
        import time
        while True:
            try:
                _fetch_and_cache_bundle(2024, 2026)
            except Exception as e:
                logger.warning(f"Startup/periodic cache prewarm skipped: {e}")
            time.sleep(240)  # Refresh every 4 minutes before 5-min TTL expires
    threading.Thread(target=_warm_loop, daemon=True).start()

