import { useNavigate } from "react-router-dom";

const Home = () => {
    const navigate = useNavigate();
  
    return (
      <div>
        <h1>Welcome to Dog Café Walking Management System!</h1>
  
        <div className="button-container">
          <button onClick={() => navigate("/login")}>
            Log In
          </button>
  
          <button onClick={() => navigate("/register")}>
            Register
          </button>
        </div>
      </div>
    );
  };
  
export default Home;