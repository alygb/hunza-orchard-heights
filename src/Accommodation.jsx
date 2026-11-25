import "./index.css";

/* =========================================================
   ACCOMMODATION CATEGORIES
========================================================= */

const accommodationCategories = [

  {
    id: "deluxe-mountain-view",

    name: "Deluxe Mountain View",

    label: "DELUXE",

    description:
      "A comfortable retreat with beautiful mountain scenery and peaceful surroundings.",

    image: "/images/deluxe-mountain-view.jpg",

    views: "Rakaposhi View · Mountain View",

    guests: "Up to 2 guests",
  },


  {
    id: "deluxe-plus",

    name: "Deluxe Plus",

    label: "DELUXE PLUS",

    description:
      "An elevated stay offering spacious comfort with spectacular mountain and valley views.",

    image: "/images/deluxe-plus.jpg",

    views: "Rakaposhi View · Golden Peak View",

    guests: "Up to 2 guests",
  },


  {
    id: "infinity-mountain-view",

    name: "Infinity Mountain View Room",

    label: "PREMIUM",

    description:
      "A premium room designed around uninterrupted views of the magnificent Hunza mountains.",

    image: "/images/infinity-mountain-view.jpg",

    views:
      "Rakaposhi View · Golden Peak View · Indus River View",

    guests: "Up to 2 guests",
  },


  {
    id: "standard-room",

    name: "Standard Room",

    label: "STANDARD",

    description:
      "A peaceful and comfortable room for travelers looking for a simple and relaxing stay.",

    image: "/images/standard-room.jpg",

    views: "Mountain Surroundings",

    guests: "Up to 2 guests",
  },


  {
    id: "family-room",

    name: "Family Room",

    label: "FAMILY",

    description:
      "Spacious accommodation designed for families, with comfortable surroundings and mountain views.",

    image: "/images/family-room.jpg",

    views: "Mountain View · Golden Peak View",

    guests: "Up to 4 guests",
  },


  {
    id: "royal-suite-view",

    name: "Royal Suit View",

    label: "ROYAL SUITE",

    description:
      "Our most refined accommodation, combining generous space, comfort and exceptional mountain views.",

    image: "/images/royal-suite.jpg",

    views:
      "Rakaposhi View · Golden Peak View · Indus River View",

    guests: "Up to 4 guests",
  },

];


/* =========================================================
   ACCOMMODATION COMPONENT
========================================================= */

function Accommodation() {

  return (

    <section
      className="accommodation-section"
      id="rooms"
    >

      {/* =================================================
          SECTION INTRO
      ================================================= */}

      <div className="accommodation-header">

        <div className="accommodation-heading-left">

          <div className="accommodation-eyebrow">

            <span>
              02
            </span>

            <p>
              OUR ACCOMMODATION
            </p>

          </div>


          <h2>

            Discover the
            <br />

            <em>
              perfect room
            </em>

            <br />

            for your stay.

          </h2>

        </div>


        <div className="accommodation-heading-right">

          <p>
            Every category is carefully designed
            to offer comfort, breathtaking mountain
            scenery and a memorable experience
            in Hunza.
          </p>


          <a
            href="/rooms"
            className="accommodation-all-link"
          >

            <span>
              Explore all accommodation
            </span>

            <span>
              →
            </span>

          </a>

        </div>

      </div>


      {/* =================================================
          CATEGORY GRID
      ================================================= */}

      <div className="accommodation-grid">

        {accommodationCategories.map(
          (category, index) => (

            <article
              className="accommodation-card"
              key={category.id}
            >

              {/* IMAGE */}

              <div className="accommodation-image">

                <img
                  src={category.image}
                  alt={category.name}
                />


                <div className="accommodation-image-number">

                  <span>
                    {String(index + 1).padStart(2, "0")}
                  </span>

                </div>

              </div>


              {/* CONTENT */}

              <div className="accommodation-card-content">

                <div className="accommodation-card-top">

                  <span className="accommodation-card-label">
                    {category.label}
                  </span>

                  <span className="accommodation-card-guests">
                    {category.guests}
                  </span>

                </div>


                <h3>
                  {category.name}
                </h3>


                <p className="accommodation-card-description">
                  {category.description}
                </p>


                <div className="accommodation-card-view">

                  <span>
                    VIEW
                  </span>

                  <strong>
                    {category.views}
                  </strong>

                </div>


                {/* BUTTONS */}

                <div className="accommodation-card-actions">

                  <a
                    href={`/category/${category.id}`}
                    className="accommodation-details-button"
                  >
                    View Details
                  </a>


                  <a
                    href={`/booking/${category.id}`}
                    className="accommodation-book-button"
                  >
                    Reserve Now
                  </a>

                </div>

              </div>

            </article>

          )
        )}

      </div>


      {/* =================================================
          BOTTOM STATEMENT
      ================================================= */}

      <div className="accommodation-bottom">

        <div className="accommodation-bottom-line"></div>

        <p>
          Six ways to experience
          <em> Hunza.</em>
        </p>

        <div className="accommodation-bottom-line"></div>

      </div>

    </section>

  );

}

export default Accommodation;