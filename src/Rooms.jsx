import "./index.css";

const categories = [
  {
    id: "deluxe-mountain-view",
    name: "Deluxe Mountain View",
    image: "/images/deluxe-mountain-view.jpg",
    views: "Rakaposhi View · Mountain View",
    description:
      "A comfortable mountain room with beautiful views of Rakaposhi and the surrounding Hunza landscape.",
  },

  {
    id: "deluxe-plus",
    name: "Deluxe Plus",
    image: "/images/deluxe-plus.jpg",
    views: "Rakaposhi View · Golden Peak View",
    description:
      "Enjoy a peaceful stay with beautiful views of Rakaposhi and Golden Peak.",
  },

  {
    id: "infinity-mountain-view",
    name: "Infinity Mountain View Room",
    image: "/images/infinity-mountain-view.jpg",
    views:
      "Rakaposhi View · Golden Peak View · Indus River View",
    description:
      "A premium mountain-view accommodation with spectacular views across the Hunza Valley.",
  },

  {
    id: "standard-room",
    name: "Standard Room",
    image: "/images/standard-room.jpg",
    views: "Mountain Surroundings",
    description:
      "A comfortable and peaceful room for guests looking for a simple stay in Hunza.",
  },

  {
    id: "family-room",
    name: "Family Room",
    image: "/images/family-room.jpg",
    views: "Mountain View · Golden Peak View",
    description:
      "A spacious room designed for families and small groups visiting Hunza.",
  },

  {
    id: "royal-suite-view",
    name: "Royal Suit View",
    image: "/images/royal-suite.jpg",
    views:
      "Rakaposhi View · Golden Peak View · Indus River View",
    description:
      "Our premium suite with spectacular mountain and river views.",
  },
];


function Rooms() {

  return (

    <div className="rooms-page">

      {/* =========================
          NAVIGATION
      ========================= */}

      <header className="rooms-page-nav">

        <a
          href="/"
          className="rooms-page-logo"
        >
          HUNZA ORCHARD HEIGHTS
        </a>

        <a
          href="/"
          className="rooms-page-back"
        >
          ← Back to Home
        </a>

      </header>


      {/* =========================
          PAGE HEADER
      ========================= */}

      <section className="rooms-page-header">

        <span>
          ACCOMMODATION
        </span>

        <h1>
          Stay with
          <br />
          <em>a view.</em>
        </h1>

        <p>
          Discover our collection of rooms and suites,
          each designed to give you a comfortable stay
          surrounded by the spectacular landscapes of Hunza.
        </p>

      </section>


      {/* =========================
          CATEGORY GRID
      ========================= */}

      <section className="rooms-category-section">

        <div className="rooms-category-grid">

          {categories.map((category) => (

            <article
              className="rooms-category-card"
              key={category.id}
            >

              {/* IMAGE */}

              <div className="rooms-category-image">

                <img
                  src={category.image}
                  alt={category.name}
                />

              </div>


              {/* CONTENT */}

              <div className="rooms-category-content">

                <span className="rooms-category-label">
                  ACCOMMODATION
                </span>

                <h2>
                  {category.name}
                </h2>

                <p className="rooms-category-views">
                  {category.views}
                </p>

                <p className="rooms-category-description">
                  {category.description}
                </p>


                {/* ACTIONS */}

                <div className="rooms-category-actions">

                  <a
                    href={`/category/${category.id}`}
                    className="view-details-button"
                  >
                    View Details
                  </a>

                  <a
                    href={`/booking/${category.id}`}
                    className="reserve-room-button"
                  >
                    Reserve Now
                  </a>

                </div>

              </div>

            </article>

          ))}

        </div>

      </section>


      {/* =========================
          FOOTER
      ========================= */}

      <footer className="rooms-page-footer">

        <div>
          HUNZA ORCHARD HEIGHTS
        </div>

        <p>
          Hunza, Gilgit-Baltistan, Pakistan
        </p>

      </footer>

    </div>

  );

}

export default Rooms;