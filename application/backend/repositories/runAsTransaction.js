const db = require("../db");

// Runs work(connection) inside one database transaction, so a save made of
// several SQL statements either fully succeeds or leaves no trace:
//   begin    - take one connection from the pool and start the transaction
//   commit   - if work finishes, every change becomes permanent
//   rollback - if anything throws, every change is undone and the error
//              is passed on to the caller
//   release  - in both cases the connection goes back to the pool
// Every statement in work must use the connection it is given, not the pool,
// or it would run outside the transaction.
async function runAsTransaction(work) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();
        const result = await work(connection);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = { runAsTransaction };
