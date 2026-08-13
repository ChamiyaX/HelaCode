import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";

const notes = [
  {
    title: "Start with the idea",
    body: "We agree what the product has to do — inquire, show work, sell, or run a tool — before talking about pages.",
  },
  {
    title: "Design and build together",
    body: "The visual direction and the engineering stay in one practice. You are not handed a mock and left to wonder.",
  },
  {
    title: "Ready for search and speed",
    body: "Structure, metadata, and performance are part of the build — not extras sold after you have already paid.",
  },
];

export function ServicesNotes() {
  return (
    <section className="border-t border-white/[0.06] py-20 sm:py-28">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            How it works
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            A personal practice, not a menu of extras.
          </Heading>
        </Reveal>
        <ol className="mt-14 grid gap-10 lg:grid-cols-3">
          {notes.map((note, index) => (
            <Reveal key={note.title} delay={index * 0.07}>
              <li className="border-t border-white/[0.06] pt-6">
                <p className="font-mono text-[0.65rem] text-amber">0{index + 1}</p>
                <Heading as="h3" size="sm" className="mt-3">
                  {note.title}
                </Heading>
                <p className="mt-3 text-cool">{note.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
