import "./index.css";

const categories = {
  "deluxe-mountain-view": {
    name: "Deluxe Mountain View",
    description:
      "A comfortable mountain retreat designed for guests who want to wake up surrounded by the spectacular landscapes of Hunza.",
    image: "/images/deluxe-mountain-view.jpg",

    views: [
      "Rakaposhi View",
      "Mountain View",
    ],

    guests: 2,

    floor:
      "Selected rooms across the hotel",

    amenities: [
      "Free Wi-Fi",
      "Private Bathroom",
      "Air Conditioning",
      "Television",
      "Breakfast Available",
      "Room Service",
    ],
  },

  "deluxe-plus": {
    name: "Deluxe Plus",
    description:
      "A spacious and refined room offering beautiful mountain scenery and a comfortable stay at Hunza Orchard Heights.",
    image: "/images/deluxe-plus.jpg",

    views: [
      "Rakaposhi View",
      "Golden Peak View",
    ],

    guests: 2,

    floor:
      "Selected rooms across the hotel",

    amenities: [
      "Free Wi-Fi",
      "Private Bathroom",
      "Air Conditioning",
      "Television",
      "Breakfast Available",
      "Room Service",
    ],
  },

  "infinity-mountain-view": {
    name: "Infinity Mountain View Room",
    description:
      "One of our most scenic room categories, offering expansive views of the surrounding mountains and Hunza Valley.",
    image: "/images/infinity-mountain-view.jpg",

    views: [
      "Rakaposhi View",
      "Golden Peak View",
      "Indus River View",
    ],

    guests: 2,

    floor:
      "5th Floor",

    amenities: [
      "Free Wi-Fi",
      "Private Bathroom",
      "Air Conditioning",
      "Television",
      "Breakfast Available",
      "Room Service",
    ],
  },

  "standard-room": {
    name: "Standard Room",
    description:
      "A peaceful and comfortable accommodation for guests looking for a relaxing stay in Hunza.",
    image: "/images/standard-room.jpg",

    views: [
      "Mountain Surroundings",
    ],

    guests: 2,

    floor:
      "1st & 2nd Floors",

    amenities: [
      "Free Wi-Fi",
      "Private Bathroom",
      "Air Conditioning",
      "Television",
      "Breakfast Available",
      "Room Service",
    ],
  },

  "family-room": {
    name: "Family Room",
    description:
      "A spacious accommodation designed for families, offering comfortable sleeping arrangements and beautiful surroundings.",
    image: "/images/family-room.jpg",

    views: [
      "Mountain View",
      "Golden Peak View",
    ],

    guests: 4,

    floor:
      "1st & 2nd Floors",

    amenities: [
      "Free Wi-Fi",
      "Private Bathroom",
      "Air Conditioning",
      "Television",
      "Breakfast Available",
      "Room Service",
    ],
  },

  "royal-suite-view": {
    name: "Royal Suit View",
    description:
      "Our most exclusive accommodation, combining generous space, premium comfort and exceptional mountain views.",
    image: "/images/royal-suite.jpg",

    views: [
      "Rakaposhi View",
      "Golden Peak View",
      "Indus River View",
    ],

    guests: 4,

    floor:
      "5th Floor",

    amenities: [
      "Free Wi-Fi",
      "Private Bathroom",
      "Air Conditioning",
      "Television",
      "Breakfast Available",
      "Room Service",
    ],
  },
};


function CategoryDetails({ categoryId }) {

  const category = categories[categoryId];


  /* =================================
     CATEGORY NOT FOUND
  ================================= */

  if (!category) {

    return (

      <div className="room-not-found">

        <h1>
          Room category not found
        </h1>

        <p>
          We couldn't find the accommodation
          category you're looking for.
        </p>

        <a href="/#rooms">
          ← Back to accommodations
        </a>

      </div>

    );

  }


  return (

    <div className="category-details-page">


      {/* =================================
          NAVIGATION
      ================================= */}

      <header className="room-details-nav">

        <a
          href="/"
          className="room-details-logo"
        >
          HUNZA ORCHARD HEIGHTS
        </a>

        <a
          href="/#rooms"
          className="back-rooms"
        >
          ← Accommodations
        </a>

      </header>


      {/* =================================
          HERO IMAGE
      ================================= */}

      <section className="category-hero">

        <img
          src={category.image}
          alt={category.name}
        />

      </section>


      {/* =================================
          CATEGORY INFORMATION
      ================================= */}

      <section className="room-information">


        <div className="room-information-main">

          <span className="room-eyebrow">
            YOUR STAY
          </span>

          <h2>
            {category.name}
          </h2>

          <p>
            {category.description}
          </p>

          <p>
            Enjoy a peaceful stay at
            Hunza Orchard Heights surrounded
            by the spectacular landscapes
            of Hunza.
          </p>

        </div>


        {/* DETAILS */}

        <div className="room-information-details">


          <div className="detail-item">

            <span>
              CATEGORY
            </span>

            <strong>
              {category.name}
            </strong>

          </div>


          <div className="detail-item">

            <span>
              FLOOR
            </span>

            <strong>
              {category.floor}
            </strong>

          </div>


          <div className="detail-item">

            <span>
              GUESTS
            </span>

            <strong>
              {category.guests}
            </strong>

          </div>


          <div className="detail-item">

            <span>
              VIEW
            </span>

            <strong>
              {category.views[0]}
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

          {category.views.map((view) => (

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

          {category.amenities.map(
            (amenity, index) => (

              <div
                className="amenity"
                key={amenity}
              >

                <span>
                  {String(index + 1).padStart(2, "0")}
                </span>

                <p>
                  {amenity}
                </p>

              </div>

            )
          )}

        </div>

      </section>


      {/* =================================
          BOOKING
      ================================= */}

      <section className="room-booking-cta">

        <span>
          {category.name}
        </span>

        <h2>
          Check availability
          <br />
          <em>for your stay.</em>
        </h2>

        <p>
          Select your dates and continue to
          the booking details. The available
          room from this category will be
          assigned automatically.
        </p>


        <div className="category-booking-actions">

          <a
            href={`/booking/${categoryId}`}
            className="book-room-button"
          >
            Check Availability →
          </a>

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

export default CategoryDetails;