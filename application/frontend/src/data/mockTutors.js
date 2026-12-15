// Demo-only tutor records. Replace with tutor API results when available.
//import { tutors } from "../data/mockTutors";
import tutor1 from "../assets/themayachen.png";
import tutor2 from "../assets/guytutor.png";
import tutor3 from "../assets/tutor4.png";
import tutor4 from "../assets/womantutor.png";

export const tutors = [
  {
    id: 1,
    name: "Brandon Smith",
    major: "English",
    photo: tutor2,
    bio: "I help students improve their writing and reading skills.",
    modality: "Both",
    availability: ["Monday", "Wednesday"],
  },
  {
    id: 2,
    name: "Maya Chen",
    major: "Computer Science",
    photo: tutor1,
    bio: "I enjoy helping students learn programming.",
    modality: "In Person",
    availability: ["Tuesday", "Thursday"],
  },
  {
    id: 3,
    name: "Daniel Ortiz",
    major: "Mathematics",
    photo: tutor3,
    bio: "I am good with calc and stats!",
    modality: "Online",
    availability: ["Friday"],
  },

  {
    id: 4,
    name: "Priya Patel",
    major: "Economics",
    photo: tutor4,
    bio: "I enjoy teaching microeconomics and macroeconomics.",
    modality: "Both",
    availability
    : ["Monday", "Friday"],
  },
];
