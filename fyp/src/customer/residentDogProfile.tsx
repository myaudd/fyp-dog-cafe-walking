import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import "./residentDogProfile.css";

type Dog = {
  residentdogid: string;
  residentdogname: string;
  residentdogage: number;
  residentdogbreed: string;
  residentdogsize: string;
  residentdoggender: string;
};

type DogPhoto = {
  // brdid: string;
  photoid: string;
  photourl: string;
  photodesc: string | null;
  customername: string;
};

const ResidentDogProfile = () => {
  const navigate = useNavigate();
  const { dogId } = useParams<{ dogId: string }>(); 
  const [dog, setDog] = useState<Dog | null>(null);
  const [photos, setPhotos] = useState<DogPhoto[]>([]);

  useEffect(() => {
    const fetchDog = async () => {
      const { data } = await supabase
        .from("residentdog")
        .select("*")
        .eq("residentdogid", dogId)
        .single();

      if (data) setDog(data);

      const { data: bookingPhotos, error: photoError } = await supabase
        .from("photo")
        .select(`
          photoid,
          photourl,
          photodesc,
          bookingresidentdog!inner (
            residentdogid,
            customer (
              customername
            )
          )
        `)
        .eq("bookingresidentdog.residentdogid", dogId);

      if (photoError) {
        console.error(photoError);
        return;
      }

      const extractPhotos: DogPhoto[] = 
        bookingPhotos?.map((photo: any) => ({
          photoid: photo.photoid,
          photourl: photo.photourl,
          photodesc: photo.photodesc,
          customername:
            photo.bookingresidentdog?.customer?.customername ?? "Anonymous",
        })) ?? [];

      setPhotos(extractPhotos)
    };

    fetchDog();
  }, [dogId]);

  if (!dog) return <p>Loading...</p>;

  const goToBook = (id: string) => {
    navigate(`/bookResidentDog/${id}`);
  };

  return (
    <div>
      <h1>{dog.residentdogname}</h1>

      <p>Age: {dog.residentdogage} years old</p>
      <p>Breed: {dog.residentdogbreed}</p>
      <p>Size: {dog.residentdogsize}</p>
      <p>Gender: {dog.residentdoggender}</p>

      <button onClick={() => goToBook(dog.residentdogid)}>Book me!</button>
    
      <h2>Recent Photos</h2>
      {photos.length === 0 ? (
        <p>No walking photos have been uploaded yet.</p>
      ) : (
        <div className="photo-gallery">
          {photos.map((photo) => (
            <div key={photo.photoid} className="photo-card">
              <img
                key={photo.photoid}
                src={photo.photourl}
                className="walking-photo"
              />
              {photo.photodesc && (
                <p className="photo-desc">
                  "{photo.photodesc}"
                </p>
              )}
              <p className="author">by {photo.customername}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ResidentDogProfile;