import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
//import "./bookResidentDog.css";

type Dog = {
  residentdogid: string;
  residentdogname: string;
};

const BookResidentDog = () => {
  const navigate = useNavigate();
  const { dogId } = useParams<{ dogId: string }>();

  const [dog, setDog] = useState<Dog | null>(null);
  const [selectedTime, setSelectedTime] = useState("");
  const [place, setPlace] = useState("");
  const [customerID, setCustomerID] = useState("");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) return;

    const user = JSON.parse(storedUser);

    if (user.role === "customer") {
      setCustomerID(user.data.customerid);
    }
  }, []);

  useEffect(() => {
    if (!dogId) return;

    const fetchDog = async () => {
      const { data } = await supabase
        .from("residentdog")
        .select("residentdogid, residentdogname")
        .eq("residentdogid", dogId)
        .single();

      if (data) setDog(data);
    };

    fetchDog();
  }, [dogId]);

  const handleConfirm = async () => {
    if (!selectedTime) {
      alert("Please select a time");
      return;
    }

    if (!place) {
      alert("Please enter a location");
      return;
    }

    if (!customerID || !dogId) {
      alert("Missing booking info");      
      return;
    }

    const session = 120;
    const requestStart = new Date(selectedTime);
    const requestEnd = new Date(requestStart.getTime() + session * 60 * 1000);
    
    const { data: approvedBooking, error: bookingError } = await supabase
      .from("bookingresidentdog")
      .select("brddatetime")
      .eq("residentdogid", dogId)
      .eq("brdstatus", "Approved");
      
    if (bookingError) {
      console.error(bookingError);
      alert("Error fetching approved bookings");
      return;
    }

    const hasConflict = approvedBooking?.some((booking) => {
      const existingStart = new Date(booking.brddatetime);
      const existingEnd = new Date(
        existingStart.getTime() + session * 60 * 1000
      );
      return (
        requestStart < existingEnd && requestEnd > existingStart
      );
    });

    if (hasConflict) {
      alert(
        "This dog is unavailable at the sleected time because it has an approved booking or is still in its cooldown period. Please choose another time."
      );
      return;
    }

    const { error } = await supabase
      .from("bookingresidentdog")
      .insert([
        {
          customerid: customerID,
          residentdogid: dogId,
          brddatetime: selectedTime,
          brdplace: place,
        },
      ]);

    if (error) {
      console.error(error);
      alert("Booking failed");
    } else {
      alert("Booking successful!");
      navigate("/customer/customerHome"); 
    }
  };

  return (
    <div>
      <h1>Book a Time</h1>

      {dog && (
        <p>Booking for: {dog.residentdogname}</p> //display the text after the dog is loaded from db
      )}

      <label>Select Date & Time:</label>
      <input
        type="datetime-local"
        value={selectedTime}
        onChange={(e) => setSelectedTime(e.target.value)}
      />

      <label>Enter location:</label>
      <input
        type="text"
        value={place}
        onChange={(e) => setPlace(e.target.value)}
      />

      <button onClick={handleConfirm} >
        Confirm Booking
      </button>
    </div>
  );
};

export default BookResidentDog;