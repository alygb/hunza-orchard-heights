import "./index.css";
import roomData from "./roomData";

function RoomDetails({ roomId }) {

  const room = roomData.find(
    (item) => item.id === roomId
  );


  /* ================================
     ROOM NOT FOUND
  ================================= */

  if (!room) {

    return (

      <div className="room-not-found">

        <h1>
          Room not found
        </h1>

        <p>
          We couldn't find the room you're looking for.
        </p>

        <a href="/rooms">
          ← Back to all rooms
        </a>

      </div>

    );

  }


  return (

    <div className="room-details-page">


      {/* =================================
          TOP NAVIGATION
      ================================= */}

      <header className="room-details-nav">

        <a
          href="/"
          className="room-details-logo"
        >
          HUNZA ORCHARD HEIGHTS
        </a>

        <a
          href="/rooms"
          className="back-rooms"
        >
          ← All Rooms
        </a>

      </header>


      {/* =================================
          ROOM HERO
      ================================= */}

      <section className="room-details-hero">

        <div className="room-details-image">

          <img
            src={room.image}
            alt={`Room ${room.id} - ${room.title}`}
          />

        </div>


        <div className="room-details-heading">

          <span>
            ROOM {room.id} · FLOOR {room.floor}
          </span>

          <h1>
            {room.title}
          </h1>

          <p>
            {room.type}
          </p>

        </div>

      </section>


      {/* =================================
          ROOM INFORMATION
      ================================= */}

      <section className="room-information">

        <div className="room-information-main">

          <span className="room-eyebrow">
            YOUR STAY
          </span>

          <h2>
            A room with
            <br />
            <em>a view.</em>
          </h2>

          <p>
            {room.description}
          </p>

          <p>
            Wake up surrounded by the spectacular
            landscapes of Hunza and enjoy a peaceful
            stay at Hunza Orchard Heights.
          </p>

        </div>


        {/* =================================
            ROOM DETAILS
        ================================= */}

        <div className="room-information-details">

          {/* ROOM */}

          <div className="detail-item">

            <span>
              ROOM
            </span>

            <strong>
              {room.id}
            </strong>

          </div>


          {/* FLOOR */}

          <div className="detail-item">

            <span>
              FLOOR
            </span>

            <strong>
              {room.floor}
            </strong>

          </div>


          {/* GUESTS */}

          <div className="detail-item">

            <span>
              GUESTS
            </span>

            <strong>
              {room.guests}
            </strong>

          </div>


          {/* VIEW */}

          <div className="detail-item">

            <span>
              VIEW
            </span>

            <strong>
              {room.views[0]}
            </strong>

          </div>


          {/* PRICE */}

          <div className="detail-item">

            <span>
              PRICE
            </span>

            <strong>
              PKR {room.price.toLocaleString()} / night
            </strong>

          </div>

        </div>

      </section>


      {/* =================================
          VIEWS
      ================================= */}

      <section className="room-view-section">

        <div>

          <span>
            YOUR VIEW
          </span>

          <h2>
            Views from
            <br />
            <em>your room.</em>
          </h2>

        </div>


        <div className="view-list">

          {room.views.map((view) => (

            <div
              className="view-item"
              key={view}
            >

              <span>
                ✓
              </span>

              <p>
                {view}
              </p>

            </div>

          ))}

        </div>

      </section>


      {/* =================================
          AMENITIES
      ================================= */}

      <section className="amenities-section">

        <div className="amenities-heading">

          <span>
            ROOM AMENITIES
          </span>

          <h2>
            Everything you need.
          </h2>

        </div>


        <div className="amenities-grid">

          <div className="amenity">
            <span>01</span>
            <p>Free Wi-Fi</p>
          </div>

          <div className="amenity">
            <span>02</span>
            <p>Private Bathroom</p>
          </div>

          <div className="amenity">
            <span>03</span>
            <p>Air Conditioning</p>
          </div>

          <div className="amenity">
            <span>04</span>
            <p>Television</p>
          </div>

          <div className="amenity">
            <span>05</span>
            <p>Breakfast Available</p>
          </div>

          <div className="amenity">
            <span>06</span>
            <p>Room Service</p>
          </div>

        </div>

      </section>


      {/* =================================
          BOOKING CTA
      ================================= */}

      <section className="room-booking-cta">

        <span>
          ROOM {room.id}
        </span>

        <h2>
          Make this room
          <br />
          <em>yours.</em>
        </h2>

        <p>
          Check availability and plan your
          stay at Hunza Orchard Heights.
        </p>


        {/* =================================
            BOOKING ACTIONS
        ================================= */}

        <div className="room-booking-actions">

          <div className="room-detail-price">

            <span>
              FROM
            </span>

            <strong>
              PKR {room.price.toLocaleString()}
            </strong>

            <small>
              / night
            </small>

          </div>


          <button
            className="book-room-button"
            onClick={() => {

              alert(
                `Booking request started for Room ${room.id}`
              );

            }}
          >
            Book This Room
          </button>

        </div>

      </section>


      {/* =================================
          FOOTER
      ================================= */}

      <footer>

        <div className="footer-logo">
          HUNZA ORCHARD HEIGHTS
        </div>

        <p>
          Hunza, Gilgit-Baltistan, Pakistan
        </p>

      </footer>

    </div>

  );

}

export default RoomDetails;