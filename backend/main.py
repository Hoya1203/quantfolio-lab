import os
import sqlite3
from fastapi import FastAPI
from pydantic import BaseModel
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "app.db")
def get_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn
def init_db():
    with get_db() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP)""")
app = FastAPI()
init_db()
@app.get("/api/health")
def health():
    return {"ok": True}
# your /api CRUD routes here — open a connection per request via get_db()
import json
import math
from typing import Literal
from fastapi import HTTPException
class WorkspaceSettings(BaseModel):
    weights: list[float]
    cycle: Literal['none', 'monthly', 'quarterly', 'yearly']
    theme: Literal['dark', 'light']
    years: Literal[5, 10, 20]
    reinvest: bool = True
with get_db() as conn:
    conn.execute('CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, settings TEXT NOT NULL)')
@app.get('/api/workspace')
def read_workspace():
    with get_db() as conn:
        row = conn.execute('SELECT settings FROM workspace WHERE id = 1').fetchone()
        if not row:
            return None
        settings = json.loads(row['settings'])
        settings.setdefault('reinvest', True)
        return settings
@app.put('/api/workspace')
def save_workspace(body: WorkspaceSettings):
    w = body.weights
    if (len(w) != 6 or not all(math.isfinite(n) and 0 <= n <= 100 for n in w)
            or abs(sum(w) - 100) > 0.001):
        raise HTTPException(status_code=422, detail='6개 자산 비중의 합은 100%여야 합니다.')
    with get_db() as conn:
        conn.execute('INSERT OR REPLACE INTO workspace VALUES (1, ?)', (json.dumps(body.dict()),))
    return {'ok': True}
