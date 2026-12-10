import type { Metadata } from "next";
import { Mail, MapPin } from "lucide-react";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with the Lumina editorial team for pitches, feedback, or privacy requests.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="space-y-5 md:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">
            Contact
          </p>
          <h1 className="font-serif text-4xl font-semibold tracking-tight text-zinc-900">
            Start a conversation.
          </h1>
          <p className="text-sm leading-relaxed text-zinc-600 sm:text-base">
            Whether you are pitching an essay, reporting a typo, or asking about
            contributor access, we read every note personally.
          </p>

          <div className="space-y-3 pt-4 text-sm text-zinc-600">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-amber-700" />
              <span>editors@lumina.blog</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-amber-700" />
              <span>Distributed Editorial Team</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-7">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
