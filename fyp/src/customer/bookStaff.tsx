import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
//import "./bookStaff.css";

type Staff = {
    staffid: string;
    staffname: string;
};

const BookStaff = () => {
    const navigate = useNavigate();
    const { staffId } = useParams<{ staffId: string }>();

    const [staff, setStaff] = useState<Staff | null>(null);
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
        if (!staffId) return;

        const fetchStaff = async () => {
            const { data } = await supabase
                .from("staff")
                .select("staffid, staffname")
                .eq("staffid", staffId)
                .single();

            if (data) setStaff(data);
        };
        
        fetchStaff();
    }, [staffId]);

    const handleConfirm = async () => {
        if (!selectedTime) {
            alert("Please select a time");
            return;
        }

        if (!place) {
            alert("Please enter a location");
            return;
        }

        if (!customerID || !staffId) {
            alert("Missing booking info");
            return;
        }

        const session = 120;
        const requestStart = new Date(selectedTime);
        const requestEnd = new Date(requestStart.getTime() + session * 60 * 1000);
        
        const { data: approvedBooking, error: bookingError } = await supabase
            .from("bookingstaff")
            .select("bsdatetime")
            .eq("staffid", staffId)
            .eq("bsstatus", "Approved");
            
        if (bookingError) {
            console.error(bookingError);
            alert("Error fetching approved bookings");
        }

        const hasConflict = approvedBooking?.some((booking) => {
            const existingStart = new Date(booking.bsdatetime);
            const existingEnd = new Date(existingStart.getTime() + session * 60 * 1000);
            
            return requestStart < existingEnd && requestEnd > existingStart;
        });
        
        if (hasConflict) {
            alert("The selected time is already booked");
            return;
        }
        
        const { error } = await supabase
            .from("bookingstaff")
            .insert([
                {
                    customerid: customerID,
                    staffid: staffId,
                    bsdatetime: selectedTime,
                    bsplace: place,
                },
            ]);
        
        if (error) {
            console.error(error);
            alert("Booking failed");
        } else {
            alert("Booking successful!");
            navigate("/customer/availableStaff");
        }
    };

    return (
        <div>
            <h1>Book a Time</h1>

            {staff && (
                <p>Booking for: {staff.staffname}</p>
            )}

            <label>Select Date & Time:</label>
            <input
                type="datetime-local"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
            />

            <label>Enter location</label>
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

export default BookStaff;