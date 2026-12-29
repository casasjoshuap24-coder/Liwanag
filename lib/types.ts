export type Survey = {
  id: string;
  poleId: string;
  latitude: number;
  longitude: number;
  workingStatus: string;
  satisfaction: number;
  notes: string;
  imageUrl: string;
  photoBase64?: string;
  capturedAt: string;
  source?: string;
};

// Private: saved in "streetlight_reporters", never in the public survey
export type Reporter = {
  uid: string;
  email: string;
  fullName: string;
  photoUrl: string;
};

export type Report = {
  gps: GeolocationCoordinates;
  photo: File;
  notes: string;
  satisfaction: number;
  complaint: string;
  reporter: Reporter;
};