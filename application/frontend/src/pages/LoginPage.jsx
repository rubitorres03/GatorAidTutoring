import { Link } from "react-router-dom";
import "../stylesheet/AuthPages.css";

function LoginPage() {
  return (
    <main>
      <h1 style = {{textAlign: "center", color: "darkslateblue"}}>Login/Register</h1>
      <p style = {{textAlign: "center" }}>Please enter your info to log into existing account, or register account</p>
      
      
      {/*Login Block*/}
      <form action="" style = {{textAlign: "center"}} > 
        <label for="login" style= {{fontSize: 20, color: "darkslateblue"}}>LOGIN<br></br></label>
        <label for="first">Username:</label>
        <input type="text" id="first" name="first" 
        placeholder="Enter your Username" required></input>
        <p style = {{marginBottom: 16}}></p>
        
        <label for="password">Password:</label>
        <input type="password" id="password" name="password" 
        placeholder="Enter your Password" required></input>
        <p style = {{marginBottom: 16}}></p>
        
        <button for="login button">Login</button>
        <p style = {{marginBottom: 16}}></p>
        
      </form>

      {/*Register Block*/}
      <form action="" style = {{textAlign: "center"}}> 
        <label for="register" style= {{fontSize: 20, color: "darkslateblue"}}>REGISTER<br></br></label>
        <label for="first">Username:</label>
        <input type="text" id="first" name="first" 
        placeholder="Enter your Username" required></input>
        <p style = {{marginBottom: 16}}></p>

        <label for="password">Password:</label>
        <input type="password" id="password" name="password" 
        placeholder="Enter your Password" required></input>
        <p style = {{marginBottom: 16}}></p>
        
        <button for="register button">Register my account</button>
        <p style = {{marginBottom: 16}}></p>

      </form>
   
    </main>
  );
}

export default LoginPage;
