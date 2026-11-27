import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from db import get_db_cursor

try:
    with get_db_cursor('NGPPDB') as cursor:
        cursor.execute("SELECT DB_NAME()")
        print("Connected to:", cursor.fetchone()[0])
        
        cursor.execute("""
        SELECT TABLE_SCHEMA, TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_NAME LIKE '%CONTRIB%' 
           OR TABLE_NAME LIKE '%DOC%' 
           OR TABLE_NAME LIKE '%LIAISON%'
           OR TABLE_NAME LIKE '%TDOC%'
        ORDER BY TABLE_NAME
        """)
        rows = cursor.fetchall()
        print(f"Found {len(rows)} matching tables in NGPPDB:")
        for r in rows:
            print(f" - {r[0]}.{r[1]}")
except Exception as e:
    print("Error connecting to NGPPDB:", e)
