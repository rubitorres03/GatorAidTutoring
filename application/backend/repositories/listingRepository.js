const mockListings = [
    {
        id: 1,
        title: "CSC 648 Software Engineering Tutoring",
        description: "Help with software engineering concepts and projects.",
        category: "Computer Science",
        price: 25,
        imageUrl: null
    },
    {
        id: 2,
        title: "MATH 226 Calculus Tutoring",
        description: "Help with derivatives and integrals.",
        category: "Mathematics",
        price: 20,
        imageUrl: null
    },
    {
        id: 3,
        title: "CSC 415 with Bierman",
        description: "Yeah you're cooked.",
        category: "Computer Science",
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
