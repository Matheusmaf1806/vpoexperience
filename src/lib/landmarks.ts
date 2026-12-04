/**
 * Parques e pontos de referência de Orlando (mapa e cálculo de distância das casas).
 * Ícones genéricos desenhados por nós (castelo, globo, onda…), nunca logos oficiais: são marcas
 * registradas de Disney, Universal e SeaWorld.
 */
export type LandmarkIcon = "castle" | "sphere" | "clapper" | "tree" | "shopping" | "globe" | "orbit" | "fish" | "wheel" | "blocks" | "plane" | "outlet";
export type LandmarkGroup = "disney" | "universal" | "seaworld" | "other";

export type Landmark = {
  key: string;
  name: string;
  short: string;
  lat: number;
  lng: number;
  icon: LandmarkIcon;
  group: LandmarkGroup;
  /** Zoom a partir do qual aparece (parques individuais só de perto). */
  minZoom?: number;
  /** Zoom até o qual aparece (o marcador do complexo some quando os parques se abrem). */
  maxZoom?: number;
  /** Nome sempre visível (os grandes); os outros aparecem de perto ou passando o mouse. */
  label?: boolean;
};

/** De longe: um marcador por complexo. De perto (zoom 12+), cada parque. */
const NEAR = 12;

export const LANDMARKS: Landmark[] = [
  { key: "wdw", name: "Walt Disney World", short: "Walt Disney World", lat: 28.385, lng: -81.563, icon: "castle", group: "disney", maxZoom: NEAR - 1, label: true },
  { key: "uo", name: "Universal Orlando", short: "Universal", lat: 28.459, lng: -81.457, icon: "globe", group: "universal", maxZoom: NEAR - 1, label: true },
  { key: "mk", name: "Magic Kingdom", short: "Magic Kingdom", lat: 28.4177, lng: -81.5812, icon: "castle", group: "disney" , minZoom: NEAR, label: true },
  { key: "epcot", name: "EPCOT", short: "EPCOT", lat: 28.3747, lng: -81.5494, icon: "sphere", group: "disney" , minZoom: NEAR, label: true },
  { key: "hs", name: "Hollywood Studios", short: "Hollywood Studios", lat: 28.3575, lng: -81.5583, icon: "clapper", group: "disney" , minZoom: NEAR, label: true },
  { key: "ak", name: "Animal Kingdom", short: "Animal Kingdom", lat: 28.3553, lng: -81.5901, icon: "tree", group: "disney" , minZoom: NEAR, label: true },
  { key: "springs", name: "Disney Springs", short: "Disney Springs", lat: 28.3707, lng: -81.5193, icon: "shopping", group: "disney" , minZoom: NEAR, label: true },
  { key: "universal", name: "Universal Orlando", short: "Universal", lat: 28.4743, lng: -81.4678, icon: "globe", group: "universal" , minZoom: NEAR, label: true },
  { key: "epic", name: "Epic Universe", short: "Epic Universe", lat: 28.4446, lng: -81.4466, icon: "orbit", group: "universal" , minZoom: NEAR, label: true },
  { key: "seaworld", name: "SeaWorld", short: "SeaWorld", lat: 28.4114, lng: -81.4612, icon: "fish", group: "seaworld" , label: true },
  { key: "icon", name: "ICON Park", short: "ICON Park", lat: 28.4433, lng: -81.4683, icon: "wheel", group: "other", minZoom: NEAR },
  { key: "legoland", name: "Legoland", short: "Legoland", lat: 27.9894, lng: -81.6904, icon: "blocks", group: "other" },
  { key: "premium", name: "Outlet Vineland", short: "Outlet Vineland", lat: 28.3893, lng: -81.4917, icon: "outlet", group: "other", minZoom: NEAR },
  { key: "mco", name: "Aeroporto MCO", short: "Aeroporto MCO", lat: 28.4312, lng: -81.3081, icon: "plane", group: "other" , label: true },
];

/** Os que entram na lista "tempo de carro" da página da casa (o mapa mostra todos). */
export const DISTANCE_KEYS = ["mk", "epcot", "springs", "universal", "epic", "seaworld", "mco", "premium"];
