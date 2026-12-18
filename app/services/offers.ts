import { type LucideIcon, PanelsTopLeft, CalendarCheck, Blocks, ShieldCheck, Gauge, ServerCog } from "lucide-react";

export type Offer = {
  name: string;
  price: string;
  icon: LucideIcon;
  summary?: string;
  features: string[];
};

export const packages: Offer[] = [
  {
    name: "Business Website",
    price: "Starting at US$499",
    icon: PanelsTopLeft,
    summary: "Give customers a place to find you, explore your services and get in touch.",
    features: [
      "Custom responsive website", "Up to 5 pages", "Contact and enquiry forms",
      "Basic SEO setup", "Mobile optimization", "Domain and deployment assistance",
    ],
  },
  {
    name: "Business Website Plus",
    price: "Starting at US$999",
    icon: CalendarCheck,
    summary: "Take bookings online and give your team control over content and enquiries.",
    features: [
      "Everything in Business Website", "Content management system",
      "Booking or reservation integration", "Customer enquiry management",
      "Third-party API integrations",
    ],
  },
  {
    name: "Custom Web Application",
    price: "Request a quote",
    icon: Blocks,
    summary: "Bring your workflows, customer records and reporting into one system.",
    features: [
      "Custom frontend and backend development", "User authentication and role-based access",
      "Admin dashboards", "Database development", "Business process automation",
      "Payment and API integrations", "Cloud deployment",
    ],
  },
];

export const plans: Offer[] = [
  {
    name: "Basic Care",
    price: "US$49/month",
    icon: ShieldCheck,
    features: ["Website monitoring", "Security and dependency updates", "Limited minor bug fixes"],
  },
  {
    name: "Business Care",
    price: "US$149/month",
    icon: Gauge,
    features: [
      "Everything in Basic Care", "Content updates", "Extended technical support",
      "Performance monitoring", "Priority support",
    ],
  },
  {
    name: "Custom Application Support",
    price: "Starting at US$299/month",
    icon: ServerCog,
    features: [
      "Application maintenance", "Backend and database support", "Bug fixes",
      "Ongoing development based on agreed scope", "Deployment support",
    ],
  },
];

export const solutions = [
  "Business websites", "Booking and reservation systems", "E-commerce platforms",
  "Customer management systems", "Admin dashboards", "Tournament and league management systems",
  "Workflow automation", "Third-party API integrations",
];
