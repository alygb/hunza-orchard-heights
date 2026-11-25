import "./FeaturedRooms.css";


const featuredRooms = [
  {
    id: "deluxe-mountain-view",
    name: "Deluxe Mountain View",
    description:
      "A comfortable room with beautiful views of the surrounding Hunza mountains.",
    image: "/images/deluxe-mountain-view.jpg",
    guests: "2 Guests",
    view: "Rakaposhi View",
  },

  {
    id: "deluxe-plus",
    name: "Deluxe Plus",
    description:
      "An elegant stay with generous space and spectacular mountain surroundings.",
    image: "/images/deluxe-plus.jpg",
    guests: "2 Guests",
    view: "Golden Peak View",
  },

  {
    id: "infinity-mountain-view",
    name: "Infinity Mountain View Room",
    description:
      "Wake up surrounded by panoramic mountain and valley views.",
    image: "/images/infinity-mountain-view.jpg",
    guests: "2 Guests",
    view: "Indus River View",
  },

  {
    id: "standard-room",
    name: "Standard Room",
    description:
      "A peaceful and comfortable room for a relaxing stay in Hunza.",
    image: "/images/standard-room.jpg",
    guests: "2 Guests",
    view: "Mountain Surroundings",
  },

  {
    id: "family-room",
    name: "Family Room",
    description:
      "A spacious accommodation designed for comfortable family stays.",
    image: "/images/family-room.jpg",
    guests: "4 Guests",
    view: "Mountain View",
  },

  {
    id: "royal-suite-view",
    name: "Royal Suit View",
    description:
      "Our spacious suite offering a refined stay with exceptional views.",
    image: "/images/royal-suite.jpg",
    guests: "4 Guests",
    view: "Rakaposhi View",
  },
];

function FeaturedRooms() {
  return (
    <section className="featured-rooms" id="rooms">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="featured-rooms-header">

        <div className="featured-rooms-label">

          <span>03</span>

          <p>
            ACCOMMODATION
          </p>

        </div>


        <div className="featured-rooms-heading">

          <h2>
            Choose your
            <br />
            <em>stay.</em>
          </h2>

          <p>
            Thoughtfully designed rooms and suites
            surrounded by the spectacular landscapes
            of Hunza.
          </p>

        </div>

      </div>


      {/* =================================================
          ROOM GRID
      ================================================= */}

      <div className="featured-room-grid">

        {featuredRooms.map((room, index) => (

          <article
            className="featured-room-card"
            key={room.id}
          >

            {/* IMAGE */}

            <div className="featured-room-image">

              <img
                src={room.image}
                alt={room.name}
              />

              <div className="featured-room-image-overlay"></div>


              <span className="featured-room-number">
                {String(index + 1).padStart(2, "0")}
              </span>

            </div>


            {/* CONTENT */}

            <div className="featured-room-content">

              <div className="featured-room-meta">

                <span>
                  {room.guests}
                </span>

                <span>
                  {room.view}
                </span>

              </div>


              <h3>
                {room.name}
              </h3>


              <p>
                {room.description}
              </p>


              <div className="featured-room-actions">

                <a
                  href={`/category/${room.id}`}
                  className="room-detail-button"
                >
                  <span>
                    View Details
                  </span>

                  <span>
                    →
                  </span>
                </a>


                <a
                  href={`/booking/${room.id}`}
                  className="room-book-button"
                >
                  Book Room
                </a>

              </div>

            </div>

          </article>

        ))}

      </div>


      {/* =================================================
          BOTTOM CTA
      ================================================= */}

      <div className="featured-rooms-bottom">

        <div>

          <span>
            HUNZA ORCHARD HEIGHTS
          </span>

          <p>
            Six ways to experience Hunza.
          </p>

        </div>


        <a
          href="/rooms"
          className="all-rooms-button"
        >
          <span>
            Explore all accommodation
          </span>

          <span>
            ↗
          </span>
        </a>

      </div>

    </section>
  );
}

export default FeaturedRooms;