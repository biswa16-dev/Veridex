export interface DemoPreset {
  id: string;
  label: string;
  category: string;
  content: string;
  hint: string;
}

export const CHAOS_PRESETS: DemoPreset[] = [
  {
    id: "flood",
    label: "Flood & Supply Disruption",
    category: "Emergency Response",
    hint: "Municipal flood & logistics triage",
    content:
      "Heavy rainfall has affected several areas near Sector 4 and Riverfront Road since 5:30 AM. Main arterial roads are flooded, public bus transportation is disrupted, and residents in Block C are reporting difficulties accessing clean water and essential diabetes medication. Someone posted on social media that the North Bridge has collapsed, though no municipal bulletin has confirmed this yet.",
  },
  {
    id: "medical",
    label: "Messy Caregiver / Triage Note",
    category: "Medical Triage",
    hint: "Caregiver notes requiring verification before action",
    content:
      "My 72-year-old father started feeling dizzy after taking his morning pills around 8 AM. He takes Metformin 500mg and Amlodipine, and maybe took an extra blood pressure tablet by mistake because the strip was torn. His blood sugar machine showed 64 mg/dL 20 minutes ago and he is sweating and slightly confused. Neighbor says give him black coffee, unsure if we should go to urgent care.",
  },
  {
    id: "civic",
    label: "Contradictory Incident Report",
    category: "Public Information",
    hint: "Conflicting local reports needing verification",
    content:
      "Reports from two local channels conflict about the chemical warehouse smoke near Industrial Phase II. Post A claims a chlorine leak forced evacuation within 3 km and schools closed at 10 AM. Post B states it was a minor electrical transformer fire contained in 15 minutes with zero hazardous release. No exact street address or fire department press release is attached.",
  },
];
