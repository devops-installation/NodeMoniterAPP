function createRecordsRepo(pool) {
  let lastSuccessAt = null;
  let lastError = null;

  async function testConnection() {
    const start = Date.now();
    try {
      const res = await pool.query('SELECT version() AS version, NOW() AS server_time');
      const latencyMs = Date.now() - start;
      lastSuccessAt = new Date().toISOString();
      lastError = null;
      return {
        connected: true,
        latencyMs,
        version: res.rows[0]?.version || 'PostgreSQL',
        serverTime: res.rows[0]?.server_time || null,
      };
    } catch (err) {
      lastError = { message: err.message, timestamp: new Date().toISOString() };
      throw err;
    }
  }

  async function listRecords({ search = '', page = 1, pageSize = 10 } = {}) {
    const safePage = Math.max(1, Number(page) || 1);
    const safePageSize = Math.min(100, Math.max(1, Number(pageSize) || 10));
    const offset = (safePage - 1) * safePageSize;
    const term = `%${String(search || '').trim()}%`;

    try {
      const countRes = await pool.query(
        `SELECT COUNT(*)::int AS total
         FROM lab_test_records
         WHERE test_name ILIKE $1 OR description ILIKE $1 OR category ILIKE $1`,
        [term]
      );
      const total = countRes.rows[0]?.total || 0;

      const dataRes = await pool.query(
        `SELECT id, test_name, description, category, test_value, created_by_instance, created_at, updated_at
         FROM lab_test_records
         WHERE test_name ILIKE $1 OR description ILIKE $1 OR category ILIKE $1
         ORDER BY created_at DESC
         LIMIT $2 OFFSET $3`,
        [term, safePageSize, offset]
      );

      lastSuccessAt = new Date().toISOString();
      lastError = null;

      return {
        records: dataRes.rows,
        total,
        page: safePage,
        pageSize: safePageSize,
        totalPages: Math.max(1, Math.ceil(total / safePageSize)),
      };
    } catch (err) {
      lastError = { message: err.message, timestamp: new Date().toISOString() };
      throw err;
    }
  }

  async function createRecord({ testName, description = '', category, testValue, instanceId = 'unknown' }) {
    try {
      const res = await pool.query(
        `INSERT INTO lab_test_records (test_name, description, category, test_value, created_by_instance)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, test_name, description, category, test_value, created_by_instance, created_at, updated_at`,
        [testName, description, category, testValue, instanceId]
      );
      lastSuccessAt = new Date().toISOString();
      lastError = null;
      return res.rows[0];
    } catch (err) {
      lastError = { message: err.message, timestamp: new Date().toISOString() };
      throw err;
    }
  }

  async function updateRecord(id, { testName, description, category, testValue }) {
    try {
      const res = await pool.query(
        `UPDATE lab_test_records
         SET test_name = $1,
             description = $2,
             category = $3,
             test_value = $4,
             updated_at = NOW()
         WHERE id = $5
         RETURNING id, test_name, description, category, test_value, created_by_instance, created_at, updated_at`,
        [testName, description, category, testValue, id]
      );
      lastSuccessAt = new Date().toISOString();
      lastError = null;
      return res.rows[0] || null;
    } catch (err) {
      lastError = { message: err.message, timestamp: new Date().toISOString() };
      throw err;
    }
  }

  async function deleteRecord(id) {
    try {
      const res = await pool.query(
        `DELETE FROM lab_test_records WHERE id = $1 RETURNING id`,
        [id]
      );
      lastSuccessAt = new Date().toISOString();
      lastError = null;
      return res.rowCount > 0;
    } catch (err) {
      lastError = { message: err.message, timestamp: new Date().toISOString() };
      throw err;
    }
  }

  function getStatusMeta() {
    return {
      lastSuccessAt,
      lastError,
      poolTotalCount: typeof pool.totalCount === 'number' ? pool.totalCount : null,
      poolIdleCount: typeof pool.idleCount === 'number' ? pool.idleCount : null,
      poolWaitingCount: typeof pool.waitingCount === 'number' ? pool.waitingCount : null,
    };
  }

  return {
    testConnection,
    listRecords,
    createRecord,
    updateRecord,
    deleteRecord,
    getStatusMeta,
  };
}

module.exports = { createRecordsRepo };
