## GatorAid | University Tutoring Website
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?logo=mysql&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-232F3E?logo=amazonaws&logoColor=white)
![Google Analytics](https://img.shields.io/badge/Google_Analytics-E37400?logo=googleanalytics&logoColor=white) 

GatorAid aims to make academic support more accessible by creating a user-friendly platform where students can connect with tutors based on their academic needs.

Developed as a collaborative software engineering capstone project at San Francisco State University. 

### Live Demo: http://team4.csc648sfsu.com/ 
- *Test student login:* `snguyen@sfsu.edu' / 'Password123!`
- *Test tutor login:* `mchen@sfsu.edu' / 'Password123!`
- Can also create your own by registering for an account.

### Project Overview

GatorAid is a full-stack web application designed to connect San Francisco State University students with peer tutors. The platform simplifies the process of finding academic support by providing a centralized space for discovering tutors, exploring services, and managing tutoring requests. GatorAid addresses the limitations of traditional campus tutoring services by connecting students with peer tutors who offer flexible scheduling, including evenings and weekends. The platform offers online and in-person tutoring, as well as messaging between students and tutors.

The project involved the complete software development lifecycle, including requirements gathering, UI/UX design, system architecture, full-stack development, testing, and cloud deployment.

### Key Features

- User registration and authentication
- Tutor search and filtering
- Tutor profiles and listing details
- Student and tutor dashboards
- Tutoring requests and appointment management
- Featured tutors and student reviews
- Responsive user interface
- Website traffic tracking through Google Analytics

### Software Stack

- Frontend - React, Vite, HTML, CSS
- Backend - Node.js, Express.js
- Database - MySQL v.9.7.2 LTS
- Cloud & Deployment - NGINX 1.30.4, AWS EC2
- Operating System - Ubuntu 26.04.1 LTS (64-bit x86)
- API - REST APIs
- Web Analytics - Google Analytics
- Project Management Tool - ClickUp
- Tools: Git/Github, Figma

### System Architecture

GatorAid follows a client-server architecture. The React frontend communicates with the Node.js and Express backend through REST APIs, while MySQL manages application data. The application is deployed on AWS EC2.

### My Role & Contributions
**Team Lead & Frontend Developer**

**Technical Contributions (frontend)**
- Designed and developed frontend components using React, JavaScript, HTML and CSSS
- Set up the React project structure and built the homepage (featured tutors, student reviews) and About Us page
- Built and improved tutor search, filtering, and listing detail interfaces
- Enhanced the student dashboard with better functionality and design
- Integrated frontend services with backend REST APIs for tutor reviews, appointment requests, and session cancellation, confirmation, completion, and decline
- Implemented grouped tutor session panels, session request controls, and schedule conflict handling
- Improved responsiveness and UX consistency across browsers and screen sizes
- Integrated Google Analytics to track website traffic and user engagement
- Participated in functionality testing, debugging, and frontend integration with backend developers
- Designed storyboard mockups in Figma that guided the initial frontend implementation for student profile and edit profile pages

**Leadership & Project Management**
- Led a 7-person team through all project milestones using Agile practices
- Assigned and tracked tasks to myself and each team member per milestone in ClickUp
- Organized team meetings, scheduling polls, and discussions on 5 milestone deliverables
- Reviewed milestone requirements to make sure the team met functional and non-functional specifications
- Created user personas and use cases that guided design decisions
- Contributed to milestone documentation and presentation preparation
- Served as the team's point of contact with the instructor and ensured on-time submission of all milestones


As both team lead and frontend developer, I contributed to the technical development of the application while coordinating a seven-member development team.

Team

| Student Name       | GitHub Username |             Role                      |
|    :---:           |     :---:       |             :---:                     |
| Rubi Torres        | rubitorres03    | Team Lead / Frontend Developer        |
| Tanya Padilla      | tanyapadilla25  | Backend Lead                          |
| John Tatlonghari   | JohnTatlonghari | Full Stack Developer                  |
| Daniel Jose Dacumos| Ddacu           | Frontend Lead                         |             
| Lucien Lucky       | LucienLucky1    | Backend Developer                     |
| Allie Young        | flimsychip      | Github Maintainer / Backend Developer |
| Riley Drake        | rdrake22        | Devops / Backend Developer            |

## Documentation
- [All Milestone Deliverables (M1-M5)](Milestones)
- [Milestone 5 (Final)](Milestones/M5)
  
### Project Management & Process
- Agile/Scrum approach with milestone-based sprints of about 2-3 weeks each (M1-M5), tracked in ClickUp
- 7-person team with weekly meetings for planning and progress updates
- Branching: `main` (stable), `dev` (integration), feature branches
- Milestone documentation (M1-M5) is in the [`/M5`](M5) folder

### Acknowledgements 
- Thanks to Instructor Anthony Souza for guidance throughout the project
- Developed as part of CSC 648 Software Engineering at San Francisco State University, Fall 2026
- Thanks to my team for their collaboration (team listed above)

## License
- This project was developed for educational purposes as part of CSC 648-848 Software Engineering at San Francisco State University. All rights reserved by the project team.

## Running the application locally

**Prerequisites** 
- Node.js
- npm
- Git
**1. Install dependencies**
From the repository root, install the backend dependencies:
```bash 
cd application/backend
npm install
```
Then install frontend dependencies:
```bash 
cd application/frontend
npm install
```
***2. Start the application**

From the repository root, run `node start.js`.
This starts the backend (`node server.js` in `application/backend`) and the frontend (`npm run dev` in `application/frontend`) together.
Press Ctrl+C to stop both.
