import Hero from "../components/Hero";
import Reveal from "../components/Reveal";

const pages = {
  privacy: {
    eyebrow: "Privacy policy",
    title: (
      <>
        Your details, <em className="gradient-text">held quietly</em>.
      </>
    ),
    intro:
      "This policy explains what LuxuryStay collects when you book, browse or stay with us, and how that information is looked after across the hotel.",
    sections: [
      {
        heading: "What we collect",
        body: "We collect the details needed to hold a reservation: your name, email, phone number, dates of stay and any preferences you share with the desk. Payment details are handled by our payment partner and are never stored on hotel systems.",
      },
      {
        heading: "How we use it",
        body: "Your information is used to confirm bookings, prepare your suite, settle invoices and answer requests during your stay. We also use it to remember preferences such as pillow type, dietary notes and preferred floor, so your next visit starts where the last one ended.",
      },
      {
        heading: "Who we share it with",
        body: "Only the teams that need it: front desk, housekeeping, dining and our payment provider. We do not sell guest data, and we do not share it with advertisers. Where a booking is made through a travel partner, only the details required to honour that booking are exchanged.",
      },
      {
        heading: "How long we keep it",
        body: "Reservation records are kept for as long as accounting and hospitality regulations require. Preference notes are kept until you ask us to remove them. Marketing emails are sent only with your consent and stop the moment you unsubscribe.",
      },
      {
        heading: "Your choices",
        body: "You can ask to see, correct or delete the information we hold about you at any time by writing to stay@luxurystay.com. Requests are acknowledged the same day and resolved within thirty days, and you can always contact the front desk directly during a stay.",
      },
    ],
  },
  terms: {
    eyebrow: "Terms & conditions",
    title: (
      <>
        The <em className="gradient-text">fine print</em>, plainly written.
      </>
    ),
    intro:
      "These terms cover reservations, arrival, departure and conduct at LuxuryStay properties. They apply to every booking made through this website, the front desk or a travel partner.",
    sections: [
      {
        heading: "Reservations",
        body: "A booking is confirmed once you receive a confirmation number and the required deposit has been processed. Rates are quoted per suite per night and include service charges unless stated otherwise; local taxes are added at checkout.",
      },
      {
        heading: "Check-in and check-out",
        body: "Suites are ready from 2:00 pm and check-out is at 12:00 noon. Early arrival and late departure are offered subject to availability, and the desk will always confirm the timing before you travel rather than leaving it to chance.",
      },
      {
        heading: "Cancellations and changes",
        body: "Free cancellation is available up to forty-eight hours before arrival on flexible rates. Non-refundable rates are charged in full at booking. Date changes are treated as a new reservation and are subject to the rates available at the time of the request.",
      },
      {
        heading: "During your stay",
        body: "Guests are responsible for the suite and its contents during their stay. Smoking is not permitted indoors, and damages beyond normal wear are charged at replacement cost. Quiet hours run from 11:00 pm to 7:00 am on every floor.",
      },
      {
        heading: "Liability and disputes",
        body: "The hotel takes reasonable care of valuables placed in the front desk safe and accepts liability for them up to the limit set by local law. Any concern raised during a stay is reviewed by the duty manager, and written complaints are answered within seven working days.",
      },
    ],
  },
  careers: {
    eyebrow: "Careers",
    title: (
      <>
        Service is a <em className="gradient-text">craft</em> here.
      </>
    ),
    intro:
      "LuxuryStay hires for temperament first and experience second. If you notice the small things and enjoy looking after people, there is a place for you on the floor.",
    sections: [
      {
        heading: "Who we look for",
        body: "People who are calm under pressure, curious about guests and precise about details. Hotel experience helps, but a genuine interest in hospitality matters more — many of our supervisors started at the front desk with no hotel background at all.",
      },
      {
        heading: "How we train",
        body: "Every new team member spends two weeks across departments: front desk, housekeeping, dining and concierge. After that, each person is paired with a senior colleague for three months, with weekly check-ins on what is working and what needs to be unlearned.",
      },
      {
        heading: "Open roles",
        body: "We regularly recruit front desk agents, housekeeping supervisors, commis chefs, concierge assistants and night managers across our twelve destinations. Roles are posted here and at the property, and internal applications are reviewed first.",
      },
      {
        heading: "Pay and benefits",
        body: "Salaries are reviewed every year against the local market. Team members receive meals on shift, uniform laundry, medical cover, paid transport for night shifts and a discounted stay allowance at sister properties after the first year.",
      },
      {
        heading: "How to apply",
        body: "Send a short note about yourself and your CV to stay@luxurystay.com with the role in the subject line. Applications are read by the hiring manager, not a filter, and every candidate hears back within ten working days.",
      },
    ],
  },
};

export default function InfoPage({ kind }) {
  const page = pages[kind];
  if (!page) return null;

  return (
    <>
      <Hero />

      <section className="section" style={{ paddingTop: 0, paddingBottom: 40 }}>
        <div className="container">
          <Reveal>
            <span className="eyebrow">{page.eyebrow}</span>
            <h1 className="display" style={{ maxWidth: "22ch" }}>
              {page.title}
            </h1>
            <p className="lead" style={{ marginTop: 16, maxWidth: "62ch" }}>
              {page.intro}
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container" style={{ maxWidth: 860 }}>
          {page.sections.map((item) => (
            <Reveal key={item.heading} className="info-block">
              <h3 style={{ marginBottom: 10, fontSize: "1.25rem" }}>{item.heading}</h3>
              <p style={{ color: "var(--muted)", lineHeight: 1.75, margin: 0 }}>{item.body}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
