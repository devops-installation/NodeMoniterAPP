const MAX_ACTIVITY = 50;
const activities = [];

function recordActivity(type, summary, status = 'success', instanceId = 'local') {
  activities.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    type,
    summary,
    status,
    instanceId,
  });
  if (activities.length > MAX_ACTIVITY) {
    activities.pop();
  }
}

function getRecentActivities(limit = 20) {
  return activities.slice(0, limit);
}

module.exports = {
  recordActivity,
  getRecentActivities,
};
