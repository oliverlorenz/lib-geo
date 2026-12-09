import type { PlaceResult } from './places.types.js';

type RawPlace = {
  id: string;
  displayName: { text: string };
  formattedAddress: string;
  location: { latitude: number; longitude: number };
  types: string[];
  rating?: number;
  userRatingCount?: number;
};

type RawPlacesApiResponse = {
  places?: RawPlace[];
};

export class PlacesMapper {
  public static fromApiResponse(response: RawPlacesApiResponse): PlaceResult[] | undefined {
    if (response.places === undefined || response.places.length === 0) {
      return undefined;
    }
    return response.places.map((place) => ({
      id: place.id,
      name: place.displayName.text,
      formattedAddress: place.formattedAddress,
      coordinates: { latitude: place.location.latitude, longitude: place.location.longitude },
      types: place.types,
      rating: place.rating,
      userRatingCount: place.userRatingCount,
    }));
  }
}
