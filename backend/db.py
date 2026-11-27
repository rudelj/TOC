import os
import socket
import pyodbc
from contextlib import contextmanager
import logging

logger = logging.getLogger("toc.db")
logging.basicConfig(level=logging.INFO)

# Production-ready configuration with fallback
DB_DRIVER = os.environ.get("DB_DRIVER", "ODBC Driver 17 for SQL Server")
DEFAULT_SERVER = os.environ.get("DB_SERVER", "etsibase.etsihq.org")
DB_USER = os.environ.get("DB_USER")
DB_PASSWORD = os.environ.get("DB_PASSWORD")
DB_TRUSTED = os.environ.get("DB_TRUSTED", "yes" if not DB_USER else "no")

def resolve_target_server(host: str) -> str:
    """If DNS for etsibase.etsihq.org fails, fallback directly to internal IP 172.27.2.40."""
    try:
        socket.gethostbyname(host)
        return host
    except Exception:
        if host.lower() in ("etsibase.etsihq.org", "etsibase"):
            logger.info("DNS resolution for %s failed, falling back to IP 172.27.2.40", host)
            return "172.27.2.40"
        return host

DB_SERVER = resolve_target_server(DEFAULT_SERVER)

def get_connection_string(db_name: str = "DSDB", server_host: str = DB_SERVER) -> str:
    srv = f"tcp:{server_host},1433" if not server_host.startswith("tcp:") else server_host
    if DB_USER and DB_PASSWORD:
        return (
            f"DRIVER={{{DB_DRIVER}}};"
            f"SERVER={srv};"
            f"DATABASE={db_name};"
            f"UID={DB_USER};"
            f"PWD={DB_PASSWORD};"
            "TrustServerCertificate=yes;"
            "MARS_Connection=yes;"
            "LoginTimeout=8;"
        )
    return (
        f"DRIVER={{{DB_DRIVER}}};"
        f"SERVER={srv};"
        f"DATABASE={db_name};"
        f"Trusted_Connection={DB_TRUSTED};"
        "TrustServerCertificate=yes;"
        "MARS_Connection=yes;"
        "LoginTimeout=8;"
    )

@contextmanager
def get_db_cursor(db_name: str = "DSDB"):
    """Context manager for obtaining a database cursor with automatic rollback/close."""
    conn_str = get_connection_string(db_name, DB_SERVER)
    conn = None
    try:
        conn = pyodbc.connect(conn_str, autocommit=True)
    except pyodbc.OperationalError as e:
        if DB_SERVER != "172.27.2.40":
            logger.warning("Connection to %s failed (%s), retrying with direct IP 172.27.2.40...", DB_SERVER, e)
            fallback_conn_str = get_connection_string(db_name, "172.27.2.40")
            conn = pyodbc.connect(fallback_conn_str, autocommit=True)
        else:
            raise

    cursor = conn.cursor()
    try:
        yield cursor
    finally:
        try:
            cursor.close()
        except Exception:
            pass
        try:
            conn.close()
        except Exception:
            pass
