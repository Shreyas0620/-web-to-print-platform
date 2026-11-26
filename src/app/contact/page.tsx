"use client";

import React, { useState } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Button, Card, Input } from "@/components/ui/primitives";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [divisionSlug, setDivisionSlug] = useState("labels-stickers");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setErrorMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, company, divisionSlug, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(data.error || "Could not send message.");
        return;
      }
      setStatus("sent");
      setName("");
      setEmail("");
      setCompany("");
      setMessage("");
    } catch {
      setStatus("error");
      setErrorMsg("Network error. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="font-display text-4xl font-bold text-[#101B19]">
          Contact Production Team
        </h1>
        <p className="mt-2 text-sm text-[#747A75]">
          Questions about custom substrates, bulk race-day runs, or laser-cut
          tolerances? Send us a note.
        </p>

        <Card className="mt-8 p-6">
          {status === "sent" ? (
            <div className="rounded-md border border-[#658B73]/40 bg-[#658B73]/10 p-4 text-sm text-[#17251F]">
              Thank you! Your inquiry has been logged and our production team
              will respond shortly.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-[#747A75]">
                    Full Name
                  </label>
                  <Input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-[#747A75]">
                    Email
                  </label>
                  <Input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.com"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-[#747A75]">
                    Company / Event (Optional)
                  </label>
                  <Input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="TrailWorks Events"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-[#747A75]">
                    Division
                  </label>
                  <select
                    value={divisionSlug}
                    onChange={(e) => setDivisionSlug(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-[#E7E7E0] bg-white px-3 text-sm"
                  >
                    <option value="labels-stickers">Labels & Stickers</option>
                    <option value="race-event-numbers">Race & Event Numbers</option>
                    <option value="mtb-boards">MTB Boards</option>
                    <option value="stamps">Stamps</option>
                    <option value="trophies">Trophies</option>
                    <option value="laser-cut-work">Laser-Cut Work</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#747A75]">
                  Project Details
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-md border border-[#E7E7E0] bg-white p-3 text-sm focus:border-[#17251F] focus:outline-none"
                  placeholder="Tell us about quantities, materials, and target delivery date..."
                />
              </div>
              {status === "error" && (
                <p className="text-xs text-red-700">{errorMsg}</p>
              )}
              <Button type="submit" disabled={status === "sending"}>
                {status === "sending" ? "Sending..." : "Send Inquiry"}
              </Button>
            </form>
          )}
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
