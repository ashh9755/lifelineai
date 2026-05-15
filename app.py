import os, time, requests
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from databricks import sql

app = FastAPI(title="Lifeline AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

WORKSPACE_URL   = os.getenv("DATABRICKS_HOST", "")
TOKEN           = os.getenv("DATABRICKS_TOKEN", "")
WAREHOUSE_ID    = os.getenv("DATABRICKS_WAREHOUSE_ID", "")
GENIE_SPACE_ID  = os.getenv("GENIE_SPACE_ID", "")

def db_headers():
    return {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}

def run_query(query: str):
    conn = sql.connect(
        server_hostname=WORKSPACE_URL.replace("https://", ""),
        http_path=f"/sql/1.0/warehouses/{WAREHOUSE_ID}",
        access_token=TOKEN,
    )
    with conn.cursor() as c:
        c.execute(query)
        rows = c.fetchall()
        cols = [d[0] for d in c.description]
    conn.close()
    return [dict(zip(cols, row)) for row in rows]

# ── KPI summary ──────────────────────────────────────────────────────────────
@app.get("/api/kpis")
def get_kpis():
    rows = run_query("""
        SELECT
            COUNT(DISTINCT CASE WHEN risk_tier='RED' THEN district_name END) AS red_districts,
            ROUND(MAX(shortage_probability_7d)*100,2)  AS peak_probability,
            ROUND(AVG(shortage_probability_7d)*100,2)  AS avg_probability,
            COUNT(DISTINCT district_name)              AS total_districts
        FROM lifeline_ai.gold.shortage_risk_predictions
        WHERE date BETWEEN '2024-10-20' AND '2024-10-30'
    """)
    return rows[0]

# ── Probability trend ─────────────────────────────────────────────────────────
@app.get("/api/trend")
def get_trend():
    return run_query("""
        SELECT date, district_name,
               ROUND(shortage_probability_7d,4) AS probability,
               risk_tier
        FROM lifeline_ai.gold.shortage_risk_predictions
        WHERE district_name IN ('Kendrapara','Balasore','Bhadrak','Jagatsinghpur','Puri')
          AND date BETWEEN '2024-10-20' AND '2024-10-30'
        ORDER BY date, district_name
    """)

# ── Top districts ─────────────────────────────────────────────────────────────
@app.get("/api/districts")
def get_districts():
    return run_query("""
        SELECT district_name,
               ROUND(AVG(shortage_probability_7d),4) AS avg_probability,
               MAX(risk_tier)                         AS peak_tier,
               COUNT(*)                               AS alert_days
        FROM lifeline_ai.gold.shortage_risk_predictions
        WHERE date BETWEEN '2024-10-23' AND '2024-10-28'
        GROUP BY district_name
        ORDER BY avg_probability DESC
        LIMIT 10
    """)

# ── Disruption events ─────────────────────────────────────────────────────────
@app.get("/api/events")
def get_events():
    return run_query("""
        SELECT event_date, district_name, disruption_type, severity,
               ROUND(CAST(shortage_probability AS DOUBLE),4) AS shortage_probability,
               trigger_signals, status
        FROM lifeline_ai.lakebase.disruption_events
        ORDER BY event_date DESC, shortage_probability DESC
    """)

# ── Agent actions ─────────────────────────────────────────────────────────────
@app.get("/api/agent-actions")
def get_agent_actions():
    return run_query("""
        SELECT district_name, action_type, agent_name, recommendation,
               estimated_recovery_days, priority_score,
               action_timestamp, status
        FROM lifeline_ai.lakebase.agent_actions
        ORDER BY action_timestamp DESC
    """)

# ── Medicine stock ────────────────────────────────────────────────────────────
@app.get("/api/medicines")
def get_medicines():
    return run_query("""
        SELECT district_name, medicine_name, criticality,
               days_of_stock_remaining,
               ROUND(days_buffer_after_7d_disruption,1) AS days_buffer,
               shortage_flag, near_shortage_flag
        FROM lifeline_ai.silver.inventory_features
        WHERE criticality = 'CRITICAL'
        ORDER BY days_of_stock_remaining ASC
    """)

# ── Tier distribution ─────────────────────────────────────────────────────────
@app.get("/api/tier-distribution")
def get_tier_distribution():
    return run_query("""
        SELECT DATE_FORMAT(date,'yyyy-MM') AS month,
               risk_tier,
               COUNT(DISTINCT district_name) AS district_count
        FROM lifeline_ai.gold.shortage_risk_predictions
        GROUP BY DATE_FORMAT(date,'yyyy-MM'), risk_tier
        ORDER BY month, risk_tier
    """)

# ── Genie Chat ────────────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    question: str
    conversation_id: str | None = None
    message_id: str | None = None

@app.post("/api/genie/ask")
def genie_ask(req: ChatRequest):
    base = f"{WORKSPACE_URL}/api/2.0/genie/spaces/{GENIE_SPACE_ID}"
    headers = db_headers()
    if req.conversation_id and req.message_id:
        # poll existing message
        poll = requests.get(
            f"{base}/conversations/{req.conversation_id}/messages/{req.message_id}",
            headers=headers, timeout=30
        )
        poll.raise_for_status()
        return poll.json()
    else:
        # start new conversation
        r = requests.post(
            f"{base}/start-conversation",
            headers=headers, json={"content": req.question}, timeout=60
        )
        r.raise_for_status()
        return r.json()

@app.post("/api/genie/poll")
def genie_poll(req: ChatRequest):
    base = f"{WORKSPACE_URL}/api/2.0/genie/spaces/{GENIE_SPACE_ID}"
    r = requests.get(
        f"{base}/conversations/{req.conversation_id}/messages/{req.message_id}",
        headers=db_headers(), timeout=30
    )
    r.raise_for_status()
    return r.json()

# ── Simulation ────────────────────────────────────────────────────────────────
class SimRequest(BaseModel):
    district: str
    disruption_type: str
    severity: str

@app.post("/api/simulate")
def simulate(req: SimRequest):
    # Replace with actual Databricks workflow/job trigger if available
    return {
        "status": "triggered",
        "district": req.district,
        "disruption_type": req.disruption_type,
        "severity": req.severity,
        "message": f"Simulation for {req.district} ({req.disruption_type} / {req.severity}) dispatched.",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    }

# ── Serve React frontend (must be last) ──────────────────────────────────────
if os.path.exists("client/build"):
    app.mount("/", StaticFiles(directory="client/build", html=True), name="ui")
