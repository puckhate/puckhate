import Container from "@components/Container";
import { H1, H2 } from "@components/Headings";
import { ChevronDownIcon } from "@heroicons/react/24/outline";

export interface FAQItem {
  question: string;
  answer: React.ReactNode;
}

export const FAQItems: FAQItem[] = [
  {
    question: "Is this the best approach?",
    answer: (
      <>
        We don't know, but to this group of fans, it feels better than
        resignation. Since Britta Curl-Salemme was drafted to the PWHL, fans
        have been vocal about their feelings. Emails and letters have been sent,
        phone calls have been made, and tickets have been cancelled. Fans have
        booed when Curl touches the puck, and booed even louder when she scores.{" "}
        <em className="italic">
          It is likely that many other players in the league share Curl's views
          and have simply kept quiet about it.
        </em>{" "}
        Curl's move to Detroit reminded everyone that any team in the league
        would sign her given the chance&mdash;she plays good hockey.
        <br />
        <br />
        For us, it provided the push needed to find another way of making our
        voices heard. Regardless of the impact on the league, at least this
        method of protest puts money into the organizations that fight for
        inclusion on a daily basis, and we think that matters. There may not be
        one right approach, but we believe that this method of protest is
        constructive.
      </>
    ),
  },
  {
    question: "Why does it matter?",
    answer: (
      <>
        It is important to let the league know how we feel by making our voices
        heard. But even more than that, it's important to support the people and
        organizations that are working to make the world a better and more
        inclusive place. The charities we recommend are actively doing the work
        to facilitate change and create supportive environments for LGBTQ+ and
        BIPOC individuals, both in the Detroit area and on a national scale.
        When you choose to donate in protest, you become an active playmaker as
        a part of that change!
      </>
    ),
  },
  {
    question: "How does it work?",
    answer: (
      <>
        The idea is simple: fans mobilize to donate to a charity of their choice
        and we record the progress here.
        <br />
        <br />
        We don't want anyone to feel constrained by these parameters. You are
        welcome to donate for any reason at all, and in any amount that feels
        right for you. You can donate for every penalty a players serves, or for
        every point she gets, or every game she plays in. You can donate{" "}
        <em className="italic">in support</em> of another player that espouses
        inclusive views. You can donate repeatedly or just once.
        <br />
        <br />
        We will happily catalogue every donation made by hockey fans in support
        of the trans community.
      </>
    ),
  },
  {
    question: "Can I donate directly to PUCKHATE?",
    answer: (
      <>
        While we appreciate your support for what we're trying to do, we'd
        rather see your contributions go to a group working to help support the
        trans community. PUCKHATE! cannot accept donations and will never
        solicit them.
      </>
    ),
  },
  {
    question: "Where does the money go?",
    answer: (
      <>
        Your money goes directly to whatever charity you chose to donate to.
        PUCKHATE! serves only as a way to track donations: we do not accept,
        process, or solicit any donations.
      </>
    ),
  },
];

export default function FAQ() {
  return (
    <Container>
      <article className="mx-auto -my-10 max-w-3xl space-y-10 pb-10">
        <header className="space-y-2">
          <H1>FAQ</H1>
        </header>
        <section>
          {FAQItems.map((faq) => (
            <details
              key={faq.question}
              className="faq-answer border-b-border-dark group hover:bg-dark-amethyst-800/40 -mx-3 px-3 py-3 transition-colors not-last:border-b"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-left [&::-webkit-details-marker]:hidden">
                <H2>{faq.question}</H2>
                <ChevronDownIcon className="block size-5 group-open:rotate-180" />
              </summary>
              <div className="text-muted mt-4">{faq.answer}</div>
            </details>
          ))}
        </section>
      </article>
    </Container>
  );
}
