from datetime import datetime
from apscheduler.schedulers.background import BackgroundScheduler
from app.gdelt_pipeline         import run_pipeline
from app.rss_pipeline      import run_rss_pipeline
from app.naval_pipeline    import start_naval_stream, stop_naval_stream
from app.aircraft_pipeline import run_aircraft_pipeline
from cleanup import run_cleanup

_scheduler = None

def start_scheduler():
    global _scheduler
    _scheduler = BackgroundScheduler()

    _scheduler.add_job(run_pipeline,          "interval", minutes=15, id="gdelt",    next_run_time=datetime.now())
    _scheduler.add_job(run_rss_pipeline,      "interval", minutes=2,  id="rss",      next_run_time=datetime.now())
    _scheduler.add_job(run_aircraft_pipeline, "interval", seconds=15, id="aircraft", next_run_time=datetime.now())
    _scheduler.add_job(run_cleanup, "interval", weeks=1, id="cleanup", next_run_time=datetime.now())

    _scheduler.start()
    start_naval_stream()
    print("Scheduler started (GDELT:15min | RSS:2min | Aircraft:15s | Naval: live stream)")
    
def stop_scheduler():
    global _scheduler
    stop_naval_stream()
    if _scheduler and _scheduler.running:
        _scheduler.shutdown(wait=False)
        print("Scheduler stopped.")