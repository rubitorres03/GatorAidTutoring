import Calendar from 'react-calendar';
import styled from 'styled-components';
import "../stylesheet/CalendarPage.css";

function CalendarPage() {
  return (
    <body>
    
    <CalendarContainer>
      <h1 className="calendar-header">My Calendar</h1>
      <Calendar />
    </CalendarContainer>

    
    <div className = "appointment-list">
      <h3>Appointments</h3>
      <button> 3:15 PM - 4:45 PM || CSC 215: Help with Assignment 05 || Taylor Drake </button>
      <button> 5:15 PM - 5:45 PM || ECON 101: Understanding Economics || John Smith </button>
    </div>
    </body>
    
    
  );
}

const CalendarContainer = styled.div`
`; 

export default CalendarPage;
