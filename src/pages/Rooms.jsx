// import { rooms } from "../data/rooms";

// function Rooms() {
//     return (
//         <main className="rooms-page">

//             <section className="rooms-page-intro">

//                 <p className="section-label">
//                     ACCOMMODATION
//                 </p>

//                 <h1>
//                     Rooms with a view.
//                     <br />
//                     <em>Stay above Hunza.</em>
//                 </h1>

//                 <p>
//                     Discover the rooms of Hunza Orchard Heights,
//                     arranged across five floors with views toward
//                     Rakaposhi, Golden Peak and the Indus River.
//                 </p>

//             </section>


//             <section className="floor-list">

//                 {rooms.map((room) => (

//                     <article
//                         key={room.id}
//                         className="inventory-room"
//                     >

//                         <div className="room-photo">
//                             <img
//                                 src={room.image}
//                                 alt={room.name}
//                             />
//                         </div>

//                         <div className="room-info">

//                             <div className="room-number">
//                                 {room.id}
//                             </div>

//                             <p className="section-label">
//                                 FLOOR {room.floor}
//                             </p>

//                             <h2>
//                                 {room.name}
//                             </h2>

//                             <div className="room-views">

//                                 {room.views.length > 0 ? (
//                                     room.views.map((view) => (
//                                         <span key={view}>
//                                             {view}
//                                         </span>
//                                     ))
//                                 ) : (
//                                     <span>
//                                         Child Room
//                                     </span>
//                                 )}

//                             </div>

//                             <div className="room-bottom">

//                                 <span>
//                                     Up to {room.capacity} guests
//                                 </span>

//                                 <span className="status available">
//                                     Available
//                                 </span>

//                             </div>

//                         </div>

//                     </article>

//                 ))}

//             </section>

//         </main>
//     );
// }

// export default Rooms;