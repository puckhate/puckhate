import type { Charity } from "@types";

import CharityPickerModal from "./components/CharityPickerModal";

interface PlaybookProps {
  charities: Charity[];
}

interface Step {
  number: string;
  title: string;
  desc: React.ReactNode;
}

export default function Playbook({ charities }: PlaybookProps) {
  const Steps: Step[] = [
    {
      number: "1",
      title: "Pick a charity.",
      desc: (
        <>
          <div>
            Pick a trans-supporting charity to donate to every time your team
            plays, wins, scores— or for any reason at all.
          </div>
          <div className="mt-3">
            <CharityPickerModal charities={charities} />
          </div>
        </>
      ),
    },
    {
      number: "2",
      title: "Donate. Keep the receipt.",
      desc: "Give what you can (even a single dollar) straight to the charity, then save the confirmation email or PDF.",
    },
    {
      number: "3",
      title: "Upload it. Make it count.",
      desc: "Drop your receipt below and watch the protest total climb throughout the season.",
    },
  ];

  return (
    <section>
      <h1 className="font-heading text-body text-center text-4xl font-black uppercase">
        The Playbook
      </h1>

      <div className="mx-auto mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        {Steps.map((step) => (
          <div
            key={step.number}
            className="bg-page border-border-dark rounded-2xl border px-7 py-9 text-center"
          >
            <div className="bg-heading-blue font-heading text-page mx-auto mb-5 flex size-15 items-center justify-center rounded-full text-3xl font-black">
              {step.number}
            </div>
            <div className="font-heading text-body mb-2.5 text-lg font-extrabold">
              {step.title}
            </div>
            <div className="text-muted">{step.desc}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
