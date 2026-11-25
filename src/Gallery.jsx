import React from "react";
import "./Gallery.css";

const galleryImages = [
  {
    image: "/images/hero.jfif",
    title: "The Mountains",
    category: "Hunza Valley",
  },
  {
    image: "/images/orc.jfif",
    title: "The Hotel",
    category: "Hunza Orchard Heights",
  },
  {
    image: "/images/front.jfif",
    title: "A Peaceful Stay",
    category: "The Property",
  },
  {
    image: "/images/peak.jfif",
    title: "Mountain Views",
    category: "Rakaposhi",
  },
  {
    image: "/images/mamtu.jpg",
    title: "The Beauty of Hunza",
    category: "Gilgit-Baltistan",
  },
];

function Gallery() {
  return (
    <section className="gallery-section" id="gallery">

      {/* HEADER */}

      <div className="gallery-header">

        <div className="gallery-number">
          <span>05</span>
          <p>THE GALLERY</p>
        </div>

        <div className="gallery-heading">

          <span>
            HUNZA ORCHARD HEIGHTS
          </span>

          <h2>
            Moments worth
            <br />
            <em>remembering.</em>
          </h2>

          <p>
            Discover the beauty of Hunza Orchard Heights,
            from peaceful interiors to spectacular mountain
            landscapes surrounding the hotel.
          </p>

        </div>

      </div>


      {/* GALLERY */}

      <div className="gallery-grid">

        {galleryImages.map((item, index) => (

          <article
            className={`gallery-card gallery-card-${index + 1}`}
            key={item.image}
          >

            <img
              src={item.image}
              alt={item.title}
              loading="lazy"
            />

            <div className="gallery-dark"></div>

            <div className="gallery-info">

              <div>

                <span>
                  {item.category}
                </span>

                <h3>
                  {item.title}
                </h3>

              </div>

              <div className="gallery-arrow">
                ↗
              </div>

            </div>

          </article>

        ))}

      </div>


      {/* FOOTER */}

      <div className="gallery-bottom">

        <div></div>

        <p>
          THE BEAUTY OF HUNZA,
          <br />
          CAPTURED IN EVERY MOMENT.
        </p>

        <div></div>

      </div>

    </section>
  );
}

export default Gallery;