/**
 * The pictures kept in public/photos. Each has a smaller copy for phones, such as
 * republic-bar-500.jpg, and lighter WebP copies: republic-bar-500.webp,
 * republic-bar-720.webp and republic-bar.webp. Remake them if a picture changes.
 * file: its name on Wikimedia Commons, where the licence is.
 * shows: only for a picture that is not of the place itself. Visitors see this label.
 * width: only for a picture narrower than 960 dots.
 */
export const PHOTO_NOTES: Record<string, { file: string; shows?: string; width?: number }> = {
  "/photos/kwame-nkrumah-memorial-park.jpg": { file: "Kwame_Nkrumah_Memorial_Park_%2821738707240%29.jpg" },
  "/photos/national-museum.jpg": { file: "Museum_Ground_floor_from_1st_floor.jpg" },
  "/photos/gallery-1957.jpg": { file: "Haltern_am_See%2C_Lavesum%2C_K%C3%BCnstlerhof%2C_Acrylfarbe_--_2021_--_5727.jpg", shows: "Paint and brush" },
  "/photos/nubuke-foundation.jpg": { file: "Nubuke_Building.jpg" },
  "/photos/dikan-center.jpg": { file: "Photographic_lenses_and_tubes_2025.jpg", shows: "Photography" },
  "/photos/makola-market.jpg": { file: "Pots_Section%2C_Makola_Market%2C_Accra%2C_Ghana.JPG" },
  "/photos/arts-centre.jpg": { file: "Beads_maker_4.jpg" },
  "/photos/accra-mall.jpg": { file: "Accra_Mall_%28Entrance%29.jpg" },
  "/photos/city-galleria.jpg": { file: "Airport_Residential_Area_towers_07.jpg", shows: "Airport area" },
  "/photos/labadi-beach.jpg": { file: "Canoe_at_Labadi_Beach_Accra.jpg" },
  "/photos/jamestown-lighthouse.jpg": { file: "Lighthouse_at_Jamestown_in_Accra.jpg" },
  "/photos/accra-zoo.jpg": { file: "Lion_in_Accra.jpg" },
  "/photos/bliss-family-entertainment.jpg": { file: "Greystone_bowling_alley_%288690512327%29.jpg", shows: "Bowling" },
  "/photos/republic-bar.jpg": { file: "Osu_at_night.jpg", shows: "Osu at night" },
  "/photos/papaye-osu.jpg": { file: "Oxford_Street%2C_Osu%2C_Ghana.jpg", width: 640 },
  "/photos/frankies-osu.jpg": { file: "Frankies_Hotel%2C_Korle-Klottey_%28P1100233%29.jpg" },
  "/photos/buka-osu.jpg": { file: "Waakye_with_kelewele%2C_spaghetti%2C_salad%2C_stew_and_shito.jpg", shows: "Ghanaian food" },
  "/photos/kukun-osu.jpg": { file: "Coffee_in_white_cup.jpg", shows: "Coffee", width: 810 },
  "/photos/azmera.jpg": { file: "Azmera_Restaurant.jpg" },
  "/photos/heritage-craft-brewery.jpg": { file: "Dargett_Craft_Beer_-Bi%C3%A8res.JPG", shows: "Craft beer" },
  "/photos/plus-233-jazz-bar.jpg": { file: "Colorful_jazz_concert_%28Unsplash%29.jpg", shows: "Live jazz" },
  "/photos/twist-labone.jpg": { file: "Labone%2C_La-Dade-Kotopon_%28IMG_20230131_195941%29.jpg", shows: "Labone at night" },
  "/photos/somewhere-nice.jpg": { file: "Plumeria_Flower_at_Kokomlemle_in_the_Greater_Accra_Region_fo_Ghana.jpg", shows: "Flowers in Kokomlemle" },
  "/photos/jenos-hotel.jpg": { file: "Hilla_Liman_Ring_Road%2C_Korle-Klottey_%28P1090888%29.jpg", shows: "Ring Road, Accra" },
  "/photos/niagara-hotel.jpg": { file: "Neighborhood_in_Adabraka.jpg", shows: "Adabraka area" },
  "/photos/la-palm.jpg": { file: "La-Palm_Royal_Beach_Hotel_04.jpg" },
  "/photos/airport-view.jpg": { file: "Airport_View_Hotel.jpg" },
  "/photos/ibis-styles.jpg": { file: "Airport_Residential_Area_towers_03.jpg", shows: "Airport area" },
  "/photos/accra-city-hotel.jpg": { file: "Accra_Central_Business_District_%28CBD%29%2C_Ghana.jpg", shows: "Accra Central area" },
  "/photos/alisa-hotel.jpg": { file: "North_Ridge%2C_Korle-Klottey_%28P1090864-2%29.jpg", shows: "North Ridge area" },
  "/photos/pelican-hotel.jpg": { file: "A_drone_footage_of_Accra_central%2C_Ghana.jpg", shows: "Accra from above" },
  "/photos/labadi-beach-hotel.jpg": { file: "Labadi_Beach_Hotel_pool_2015.jpg", width: 500 },
  "/photos/marriott-accra.jpg": { file: "Outside-View.jpg" },
  "/photos/movenpick-accra.jpg": { file: "M%C3%B6venpick_Ambassador_Hotel_Accra_Ghana.jpg" },
  "/photos/kempinski-accra.jpg": { file: "Kempinski_Hotel_in_Accra_2.jpg" },
};
