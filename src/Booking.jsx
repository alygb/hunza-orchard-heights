import { useState } from "react";
import "./Booking.css";

/* =========================================================
   ROOM CATEGORIES
========================================================= */

const categories = {
  "deluxe-mountain-view": {
    name: "Deluxe Mountain View",
    price: 18000,
    image: "/images/deluxe-mountain-view.jpg",
    views: ["Rakaposhi View", "Mountain View"],
    guests: 2,
    totalRooms: 4,
  },

  "deluxe-plus": {
    name: "Deluxe Plus",
    price: 22000,
    image: "/images/deluxe-plus.jpg",
    views: ["Rakaposhi View", "Golden Peak View"],
    guests: 2,
    totalRooms: 3,
  },

  "infinity-mountain-view": {
    name: "Infinity Mountain View Room",
    price: 28000,
    image: "/images/infinity-mountain-view.jpg",
    views: [
      "Rakaposhi View",
      "Golden Peak View",
      "Indus River View",
    ],
    guests: 2,
    totalRooms: 3,
  },

  "standard-room": {
    name: "Standard Room",
    price: 15000,
    image: "/images/standard-room.jpg",
    views: ["Mountain Surroundings"],
    guests: 2,
    totalRooms: 2,
  },

  "family-room": {
    name: "Family Room",
    price: 24000,
    image: "/images/family-room.jpg",
    views: ["Mountain View", "Golden Peak View"],
    guests: 4,
    totalRooms: 4,
  },

  "royal-suite-view": {
    name: "Royal Suit View",
    price: 35000,
    image: "/images/royal-suite.jpg",
    views: [
      "Rakaposhi View",
      "Golden Peak View",
      "Indus River View",
    ],
    guests: 4,
    totalRooms: 2,
  },
};


/* =========================================================
   HOTEL GALLERY
========================================================= */

const hotelGallery = [
  {
    image: "/images/hero.jfif",
    alt: "Hunza Orchard Heights",
  },

  {
    image: "/images/orc.jfif",
    alt: "Hunza Orchard Heights hotel",
  },

  {
    image: "/images/front.jfif",
    alt: "Hunza mountain view",
  },

  {
    image: "/images/peak.jfif",
    alt: "Hunza hotel room",
  },

  {
    image: "/images/mamtu.jpg",
    alt: "Hunza mountain landscape",
  },
];


/* =========================================================
   BOOKING COMPONENT
========================================================= */

function Booking({ categoryId }) {

  /* =======================================================
     READ URL PARAMETERS

     This allows the homepage booking bar to send:
     /booking?checkIn=...&checkOut=...&adults=...&children=...
  ======================================================= */

  const searchParams = new URLSearchParams(
    window.location.search
  );

  const initialCheckIn =
    searchParams.get("checkIn") || "";

  const initialCheckOut =
    searchParams.get("checkOut") || "";

  const initialAdults =
    Number(searchParams.get("adults")) || 2;

  const initialChildren =
    Number(searchParams.get("children")) || 0;


  /* =======================================================
     SELECTED CATEGORY

     If URL is /booking/deluxe-mountain-view,
     this will contain that room.

     If URL is /booking,
     category will be null and all rooms will be shown.
  ======================================================= */

  const category =
    categoryId && categories[categoryId]
      ? categories[categoryId]
      : null;


  /* =======================================================
     SEARCH STATE
  ======================================================= */

  const [checkIn, setCheckIn] =
    useState(initialCheckIn);

  const [checkOut, setCheckOut] =
    useState(initialCheckOut);

  const [adults, setAdults] =
    useState(initialAdults);

  const [children, setChildren] =
    useState(initialChildren);

  const [rooms, setRooms] =
    useState(1);

  const [searched, setSearched] =
    useState(
      Boolean(
        initialCheckIn &&
        initialCheckOut
      )
    );


  /* =======================================================
     SELECTED ROOM FOR BOOKING

     This is separate from category so /booking
     can first show all rooms.
  ======================================================= */

  const [selectedCategoryId, setSelectedCategoryId] =
    useState(
      categoryId && categories[categoryId]
        ? categoryId
        : ""
    );


  const selectedCategory =
    selectedCategoryId &&
    categories[selectedCategoryId]
      ? categories[selectedCategoryId]
      : null;


  /* =======================================================
     AVAILABLE ROOMS
  ======================================================= */

  const [availableRooms, setAvailableRooms] =
    useState(0);


  /* =======================================================
     GUEST DETAILS
  ======================================================= */

  const [guestName, setGuestName] =
    useState("");

  const [phone, setPhone] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [specialRequest, setSpecialRequest] =
    useState("");


  /* =======================================================
     CONFIRMATION
  ======================================================= */

  const [confirmed, setConfirmed] =
    useState(false);


  /* =======================================================
     CALCULATE NIGHTS
  ======================================================= */

  let nights = 1;

  if (checkIn && checkOut) {

    const start =
      new Date(checkIn);

    const end =
      new Date(checkOut);

    const difference =
      end.getTime() -
      start.getTime();

    const calculatedNights =
      Math.ceil(
        difference /
        (1000 * 60 * 60 * 24)
      );

    if (calculatedNights > 0) {
      nights = calculatedNights;
    }
  }


  /* =======================================================
     PRICE

     IMPORTANT:
     Only calculate price when a room has
     actually been selected.
  ======================================================= */

  const roomTotal =
    selectedCategory
      ? selectedCategory.price *
        nights *
        rooms
      : 0;


  /* =======================================================
     CHECK AVAILABILITY
  ======================================================= */

  function handleAvailability(event) {

    if (event) {
      event.preventDefault();
    }


    /* CHECK DATES */

    if (!checkIn || !checkOut) {

      alert(
        "Please select your check-in and check-out dates."
      );

      return;
    }


    /* CHECK DATE ORDER */

    if (
      new Date(checkOut) <=
      new Date(checkIn)
    ) {

      alert(
        "Check-out date must be after check-in date."
      );

      return;
    }


    /* =====================================================
       IF A SPECIFIC ROOM WAS SELECTED
    ===================================================== */

    if (selectedCategory) {

      const roomsAvailable =
        selectedCategory.totalRooms;

      setAvailableRooms(
        roomsAvailable
      );

    } else {

      /*
        General booking page.

        For now we show all categories.
        Later this can connect to a real
        availability database.
      */

      setAvailableRooms(1);
    }


    setSearched(true);


    /* SCROLL TO RESULTS */

    setTimeout(() => {

      document
        .getElementById("available-room")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });

    }, 100);
  }


  /* =======================================================
     SELECT ROOM
  ======================================================= */

  function handleSelectRoom(id) {

    setSelectedCategoryId(id);


    setTimeout(() => {

      document
        .getElementById("guest-details")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });

    }, 100);
  }


  /* =======================================================
     CONFIRM BOOKING
  ======================================================= */

  function handleBooking(event) {

    event.preventDefault();


    if (!selectedCategory) {

      alert(
        "Please select a room category first."
      );

      return;
    }


    if (
      !guestName.trim() ||
      !phone.trim() ||
      !email.trim()
    ) {

      alert(
        "Please complete all required guest details."
      );

      return;
    }


    setConfirmed(true);


    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }


  /* =======================================================
     CATEGORY NOT FOUND

     Only show this when a categoryId was provided
     but does not exist.
  ======================================================= */

  if (
    categoryId &&
    !categories[categoryId]
  ) {

    return (

      <div className="booking-page">

        <header className="booking-nav">

          <a
            href="/"
            className="booking-logo"
          >
            HUNZA ORCHARD HEIGHTS
          </a>

        </header>


        <main className="booking-not-found">

          <span>
            ACCOMMODATION
          </span>

          <h1>
            Room category
            <br />
            <em>not found.</em>
          </h1>

          <p>
            We couldn't find the accommodation
            you selected.
          </p>

          <a
            href="/booking"
            className="booking-home-button"
          >
            View all rooms
          </a>

        </main>

      </div>
    );
  }


  /* =======================================================
     CONFIRMATION SCREEN
  ======================================================= */

  if (confirmed && selectedCategory) {

    return (

      <div className="booking-page">

        <header className="booking-nav">

          <a
            href="/"
            className="booking-logo"
          >
            HUNZA ORCHARD HEIGHTS
          </a>

        </header>


        <main className="booking-confirmation">

          <span className="confirmation-eyebrow">
            RESERVATION REQUEST RECEIVED
          </span>


          <h1>
            Thank you,
            <br />
            <em>{guestName}</em>
          </h1>


          <p className="confirmation-message">

            Your reservation request for{" "}

            <strong>
              {selectedCategory.name}
            </strong>

            {" "}has been received.

            Our team will contact you to
            confirm your reservation.

          </p>


          <div className="confirmation-card">

            <div>

              <span>
                ROOM
              </span>

              <strong>
                {selectedCategory.name}
              </strong>

            </div>


            <div>

              <span>
                CHECK-IN
              </span>

              <strong>
                {checkIn}
              </strong>

            </div>


            <div>

              <span>
                CHECK-OUT
              </span>

              <strong>
                {checkOut}
              </strong>

            </div>


            <div>

              <span>
                GUESTS
              </span>

              <strong>

                {adults} Adults

                {children > 0
                  ? ` · ${children} Children`
                  : ""}

              </strong>

            </div>


            <div>

              <span>
                ROOMS
              </span>

              <strong>
                {rooms}
              </strong>

            </div>


            <div>

              <span>
                TOTAL
              </span>

              <strong>
                PKR {roomTotal.toLocaleString()}
              </strong>

            </div>

          </div>


          <div className="confirmation-contact">

            <span>
              Hunza, Gilgit-Baltistan, Pakistan
            </span>

            <span>
              +92 XXX XXXXXXX
            </span>

            <span>
              info@hunzaorchardheights.com
            </span>

          </div>


          <a
            href="/"
            className="booking-home-button"
          >
            Return to Homepage
          </a>

        </main>

      </div>
    );
  }


  /* =======================================================
     MAIN BOOKING PAGE
  ======================================================= */

  return (

    <div className="booking-page">


      {/* =================================================
          NAVIGATION
      ================================================= */}

      <header className="booking-nav">

        <a
          href="/"
          className="booking-logo"
        >
          HUNZA ORCHARD HEIGHTS
        </a>


        <a
          href={
            categoryId
              ? `/category/${categoryId}`
              : "/"
          }
          className="booking-back"
        >
          ← Back
        </a>

      </header>


      {/* =================================================
          BOOKING INTRO
      ================================================= */}

      <section className="booking-header">

        <span>
          RESERVATIONS
        </span>


        <h1>

          Book your
          <br />

          <em>
            stay.
          </em>

        </h1>


        <p>

          Find availability at Hunza Orchard Heights
          and plan your stay surrounded by the
          spectacular mountains of Hunza.

        </p>

      </section>


      {/* =================================================
          BOOKING SEARCH

          THIS IS NOW AT THE TOP
          BEFORE THE GALLERY
      ================================================= */}

      <section
        className="booking-search-section"
        id="booking-search"
      >

        <div className="booking-search-heading">

          <span>
            PLAN YOUR STAY
          </span>

          <h2>
            Check availability
          </h2>

          <p>
            Select your dates and number of guests
            to see available accommodation.
          </p>

        </div>


        <form
          className="booking-search-box"
          onSubmit={handleAvailability}
        >


          {/* CHECK-IN */}

          <div className="booking-search-field">

            <label htmlFor="booking-checkin">
              CHECK-IN
            </label>

            <input
              id="booking-checkin"
              type="date"
              value={checkIn}
              onChange={(event) =>
                setCheckIn(
                  event.target.value
                )
              }
              required
            />

          </div>


          {/* CHECK-OUT */}

          <div className="booking-search-field">

            <label htmlFor="booking-checkout">
              CHECK-OUT
            </label>

            <input
              id="booking-checkout"
              type="date"
              value={checkOut}
              onChange={(event) =>
                setCheckOut(
                  event.target.value
                )
              }
              required
            />

          </div>


          {/* ADULTS */}

          <div className="booking-search-field">

            <label htmlFor="booking-adults">
              ADULTS
            </label>

            <select
              id="booking-adults"
              value={adults}
              onChange={(event) =>
                setAdults(
                  Number(
                    event.target.value
                  )
                )
              }
            >

              <option value="1">
                1 Adult
              </option>

              <option value="2">
                2 Adults
              </option>

              <option value="3">
                3 Adults
              </option>

              <option value="4">
                4 Adults
              </option>

            </select>

          </div>


          {/* CHILDREN */}

          <div className="booking-search-field">

            <label htmlFor="booking-children">
              CHILDREN
            </label>

            <select
              id="booking-children"
              value={children}
              onChange={(event) =>
                setChildren(
                  Number(
                    event.target.value
                  )
                )
              }
            >

              <option value="0">
                No Children
              </option>

              <option value="1">
                1 Child
              </option>

              <option value="2">
                2 Children
              </option>

              <option value="3">
                3 Children
              </option>

            </select>

          </div>


          {/* ROOMS */}

          <div className="booking-search-field">

            <label htmlFor="booking-rooms">
              ROOMS
            </label>

            <select
              id="booking-rooms"
              value={rooms}
              onChange={(event) =>
                setRooms(
                  Number(
                    event.target.value
                  )
                )
              }
            >

              <option value="1">
                1 Room
              </option>

              <option value="2">
                2 Rooms
              </option>

              <option value="3">
                3 Rooms
              </option>

            </select>

          </div>


          {/* BUTTON */}

          <button
            type="submit"
            className="booking-search-button"
          >

            Check Availability

            <span>
              →
            </span>

          </button>

        </form>

      </section>


      {/* =================================================
          HOTEL GALLERY
      ================================================= */}

      <section className="booking-gallery-section">

        <div className="booking-gallery-heading">

          <span>
            HUNZA ORCHARD HEIGHTS
          </span>

          <h2>

            A stay surrounded
            <br />

            <em>
              by mountains.
            </em>

          </h2>

        </div>


        <div className="booking-gallery">

          {hotelGallery.map(
            (item, index) => (

              <div
                className={`gallery-image gallery-image-${index + 1}`}
                key={item.image}
              >

                <img
                  src={item.image}
                  alt={item.alt}
                />

              </div>

            )
          )}

        </div>


        {/* =================================================
            CONTACT INFORMATION — ONE SINGLE LINE
        ================================================= */}

        <div className="hotel-contact-line">

          <div className="hotel-contact-item">

            <span>
              LOCATION
            </span>

            <strong>
              Hunza, Gilgit-Baltistan, Pakistan
            </strong>

          </div>


          <div className="hotel-contact-divider"></div>


          <div className="hotel-contact-item">

            <span>
              PHONE
            </span>

            <strong>
              +92 XXX XXXXXXX
            </strong>

          </div>


          <div className="hotel-contact-divider"></div>


          <div className="hotel-contact-item">

            <span>
              EMAIL
            </span>

            <strong>
              info@hunzaorchardheights.com
            </strong>

          </div>

        </div>

      </section>


      {/* =================================================
          HOTEL HIGHLIGHTS
      ================================================= */}

      <section className="hotel-highlights-section">

        <div className="hotel-highlights-heading">

          <span>
            THE HOTEL
          </span>

          <h2>

            Everything you need
            <br />

            for your stay.

          </h2>

        </div>


        <div className="hotel-highlights-grid">


          <div className="hotel-highlight">

            <span>
              01
            </span>

            <h3>
              Mountain Views
            </h3>

            <p>

              Wake up to spectacular views
              of the surrounding mountains
              and Hunza Valley.

            </p>

          </div>


          <div className="hotel-highlight">

            <span>
              02
            </span>

            <h3>
              Comfortable Rooms
            </h3>

            <p>

              Carefully designed rooms
              provide a peaceful place
              to relax after exploring Hunza.

            </p>

          </div>


          <div className="hotel-highlight">

            <span>
              03
            </span>

            <h3>
              Family Friendly
            </h3>

            <p>

              Accommodation options are
              available for couples, families
              and groups.

            </p>

          </div>


          <div className="hotel-highlight">

            <span>
              04
            </span>

            <h3>
              Free Wi-Fi
            </h3>

            <p>

              Stay connected during your
              visit with complimentary
              Wi-Fi.

            </p>

          </div>


        </div>

      </section>


      {/* =================================================
          AVAILABLE ACCOMMODATION
      ================================================= */}

      {searched && (

        <section
          className="available-categories-section"
          id="available-room"
        >

          <div className="available-heading">

            <span>
              AVAILABLE ACCOMMODATION
            </span>

            <h2>
              Choose your stay.
            </h2>

            <p>

              {selectedCategory
                ? `We found ${availableRooms} room${
                    availableRooms === 1
                      ? ""
                      : "s"
                  } available for your selected dates.`
                : "Select the accommodation category that best suits your stay."}

            </p>

          </div>


          <div className="available-categories-grid">

            {Object.entries(categories).map(
              ([id, item]) => (

                <article
                  className={`available-category-card ${
                    selectedCategoryId === id
                      ? "selected"
                      : ""
                  }`}
                  key={id}
                >


                  {/* IMAGE */}

                  <div className="available-category-image">

                    <img
                      src={item.image}
                      alt={item.name}
                    />

                    <span>
                      AVAILABLE
                    </span>

                  </div>


                  {/* CONTENT */}

                  <div className="available-category-content">

                    <span className="available-category-label">
                      ACCOMMODATION
                    </span>


                    <h3>
                      {item.name}
                    </h3>


                    <p className="available-category-views">

                      {item.views.join(" · ")}

                    </p>


                    <div className="available-category-info">

                      <div>

                        <span>
                          GUESTS
                        </span>

                        <strong>
                          Up to {item.guests}
                        </strong>

                      </div>


                      <div>

                        <span>
                          STAY
                        </span>

                        <strong>

                          {nights}{" "}

                          {nights === 1
                            ? "Night"
                            : "Nights"}

                        </strong>

                      </div>

                    </div>


                    {/* PRICE */}

                    <div className="available-category-price">

                      <span>
                        FROM
                      </span>

                      <strong>
                        PKR {item.price.toLocaleString()}
                      </strong>

                      <small>
                        per room / night
                      </small>

                    </div>


                    {/* ACTIONS */}

                    <div className="available-category-actions">


                      <a
                        href={`/category/${id}`}
                        className="category-detail-button"
                      >

                        View Details

                        <span>
                          ↗
                        </span>

                      </a>


                      <button
                        type="button"
                        className="category-reserve-button"
                        onClick={() =>
                          handleSelectRoom(id)
                        }
                      >

                        {selectedCategoryId === id
                          ? "Selected"
                          : "Select Room"}

                        <span>
                          →
                        </span>

                      </button>


                    </div>

                  </div>

                </article>

              )
            )}

          </div>

        </section>

      )}


      {/* =================================================
          GUEST DETAILS
      ================================================= */}

      {searched && selectedCategory && (

        <section
          className="guest-details-section"
          id="guest-details"
        >

          <div className="guest-details-heading">

            <span>
              YOUR RESERVATION
            </span>

            <h2>
              Complete your booking.
            </h2>

            <p>
              Enter your details below and
              we'll prepare your reservation request.
            </p>

          </div>


          <div className="selected-room-summary">

            <div className="selected-room-image">

              <img
                src={selectedCategory.image}
                alt={selectedCategory.name}
              />

            </div>


            <div className="selected-room-content">

              <span>
                SELECTED ROOM
              </span>

              <h3>
                {selectedCategory.name}
              </h3>

              <p>
                {selectedCategory.views.join(" · ")}
              </p>


              <div className="selected-room-meta">

                <div>

                  <span>
                    DATES
                  </span>

                  <strong>
                    {checkIn} → {checkOut}
                  </strong>

                </div>


                <div>

                  <span>
                    GUESTS
                  </span>

                  <strong>

                    {adults} Adults

                    {children > 0
                      ? ` · ${children} Children`
                      : ""}

                  </strong>

                </div>


                <div>

                  <span>
                    ROOMS
                  </span>

                  <strong>
                    {rooms}
                  </strong>

                </div>


                <div>

                  <span>
                    TOTAL
                  </span>

                  <strong>
                    PKR {roomTotal.toLocaleString()}
                  </strong>

                </div>

              </div>

            </div>

          </div>


          {/* GUEST FORM */}

          <form
            className="guest-form"
            onSubmit={handleBooking}
          >

            <h3>
              Guest details
            </h3>


            <div className="guest-form-grid">


              {/* NAME */}

              <div>

                <label htmlFor="guest-name">
                  FULL NAME *
                </label>

                <input
                  id="guest-name"
                  type="text"
                  placeholder="Your full name"
                  value={guestName}
                  onChange={(event) =>
                    setGuestName(
                      event.target.value
                    )
                  }
                  required
                />

              </div>


              {/* PHONE */}

              <div>

                <label htmlFor="guest-phone">
                  PHONE *
                </label>

                <input
                  id="guest-phone"
                  type="tel"
                  placeholder="+92..."
                  value={phone}
                  onChange={(event) =>
                    setPhone(
                      event.target.value
                    )
                  }
                  required
                />

              </div>


              {/* EMAIL */}

              <div>

                <label htmlFor="guest-email">
                  EMAIL *
                </label>

                <input
                  id="guest-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) =>
                    setEmail(
                      event.target.value
                    )
                  }
                  required
                />

              </div>


              {/* SPECIAL REQUEST */}

              <div>

                <label htmlFor="special-request">
                  SPECIAL REQUEST
                </label>

                <input
                  id="special-request"
                  type="text"
                  placeholder="Optional"
                  value={specialRequest}
                  onChange={(event) =>
                    setSpecialRequest(
                      event.target.value
                    )
                  }
                />

              </div>

            </div>


            <div className="booking-form-bottom">

              <div className="booking-form-total">

                <span>
                  TOTAL FOR YOUR STAY
                </span>

                <strong>
                  PKR {roomTotal.toLocaleString()}
                </strong>

                <small>

                  PKR{" "}
                  {selectedCategory.price.toLocaleString()}
                  {" "}per room / night

                </small>

              </div>


              <button
                type="submit"
                className="confirm-booking-button"
              >

                Confirm Reservation

                <span>
                  →
                </span>

              </button>

            </div>

          </form>

        </section>

      )}


      {/* =================================================
          FOOTER
      ================================================= */}

      <footer className="booking-footer">

        <div className="booking-footer-logo">
          HUNZA ORCHARD HEIGHTS
        </div>

        <p>
          Hunza, Gilgit-Baltistan, Pakistan
        </p>

        <p>
          © {new Date().getFullYear()}
          {" "}
          Hunza Orchard Heights
        </p>

      </footer>


    </div>
  );
}


export default Booking;