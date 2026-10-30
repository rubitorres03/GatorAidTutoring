const mockListings = [
    {
        id: 1,
        title: "Theodore Reiss",
        description: "CSC 101 Introduction to Computing | Helps beginner computer Science",
        category: "Computer Science",
        price: 25,
        imageUrl: null
    },
    {
        id: 2,
        title: "Matthew Maths",
        description: "MATH 226 Calculus | Help with derivatives and integrals.",
        category: "Mathematics",
        price: 20,
        imageUrl: null
    },
    {
        id: 3,
        title: "Puter Science",
        description: "CSC 415 | Yeah you're cooked.",
        category: "Computer Science",
        price: 30,
        imageUrl: null
    },
    {
        id: 4,
        title: "Sara Hernandez",
        description: "ECON 101 | Helps beginner Economic students",
        category: "Economics",
        price: 30,
        imageUrl: null
    }
];

// temp data until sql schema/tables are ready
async function findAllListings() {
    return mockListings;
}

module.exports = {
    findAllListings
};
