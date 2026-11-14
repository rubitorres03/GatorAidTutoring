// const mockListings = [
//     {
//         id: 1,
//         title: "Theodore Reiss",
//         description: "CSC 101 Introduction to Computing | Helps beginner computer Science",
//         category: "Computer Science",
//         price: 25,
//         imageUrl: null
//     },
//     {
//         id: 2,
//         title: "Matthew Maths",
//         description: "MATH 226 Calculus | Help with derivatives and integrals.",
//         category: "Mathematics",
//         price: 20,
//         imageUrl: null
//     },
//     {
//         id: 3,
//         title: "Puter Science",
//         description: "CSC 415 | Yeah you're cooked.",
//         category: "Computer Science",
//         price: 30,
//         imageUrl: null
//     },
//     {
//         id: 4,
//         title: "Sara Hernandez",
//         description: "ECON 101 | Helps beginner Economic students",
//         category: "Economics",
//         price: 30,
//         imageUrl: null
//     }
// ];

const db = require("../db");

async function findAllListings(search = "", category = "") {
    // remove extra spaces from user input
    const cleanSearch = search.trim();
    const cleanCategory = category.trim();

    // make it so search text can be found anywhere inside title or desc
    const searchPattern = `%${cleanSearch}%`;

    const sql = `
        SELECT
            TUTOR_LISTING_ID AS id,
            TITLE AS title,
            DESCRIPTION AS description,
            CATEGORY AS category,
            PRICE AS price,
            IMAGE_URL AS imageUrl
        FROM TUTOR_LISTING

        WHERE
            (
                ? = ''
                OR LOWER(TITLE) LIKE LOWER(?)
                OR LOWER(DESCRIPTION) LIKE LOWER(?)
            )
            AND
            (
                ? = ''
                OR LOWER(CATEGORY) = LOWER(?)
            )

        ORDER BY TUTOR_LISTING_ID;
    `;

    const values = [
        cleanSearch,
        searchPattern,
        searchPattern,
        cleanCategory,
        cleanCategory
    ];

    // execute sql query
    const [rows] = await db.execute(sql, values);

    return rows;
}

async function findListingById(id) {
    const [rows] = await db.execute(`
        SELECT
            TUTOR_LISTING_ID AS id,
            TITLE AS title,
            DESCRIPTION AS description,
            CATEGORY AS category,
            PRICE AS price,
            IMAGE_URL AS imageUrl
        FROM TUTOR_LISTING
        WHERE TUTOR_LISTING_ID = ?
        LIMIT 1;
    `, [id]);

    return rows[0] || null;
}

module.exports = {
    findAllListings,
    findListingById
};
