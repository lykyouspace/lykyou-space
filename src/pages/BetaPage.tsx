import { Link } from "react-router-dom";
import { ArrowRight, Bug, CheckCircle2, Globe2, Lightbulb, Users } from "lucide-react";
import "./beta-page.css";

export default function BetaPage() {
  return <main className="beta-page">
    <div className="beta-shell">
      <header className="beta-hero">
        <div className="beta-brand"><span className="beta-mark">L✦</span> LYKYOU <b>SPACE</b></div>
        <div className="beta-kicker"><Globe2 size={13}/> YOUR PEOPLE. YOUR SPACE. YOUR LYKN UNIVERSE.</div>
        <h1>Our universe<br/><span>is open.</span></h1>
        <p className="beta-lead">LYKYOU Space is now open to LYKYOUs worldwide. Create your account, meet fellow fans, explore the community and help us keep making the Space better.</p>
        <div className="beta-status"><span className="beta-status-dot"/> COMMUNITY OPEN · WORLDWIDE MEMBERSHIP</div>
      </header>
      <section className="beta-intro-grid">
        <article className="beta-info-card"><Users/><h2>Find your people</h2><p>Meet LYKYOUs across countries, connect around your bias and join fandom conversations.</p></article>
        <article className="beta-info-card"><Lightbulb/><h2>Help it grow</h2><p>Share ideas, request features and tell us what would make your community experience better.</p></article>
        <article className="beta-info-card"><Bug/><h2>Report an issue</h2><p>Found something broken or incorrect? The Space Support Desk is open to every member.</p></article>
      </section>
      <section className="beta-success">
        <CheckCircle2 size={38}/><div className="beta-kicker">WELCOME TO THE COMMUNITY</div>
        <h2>Come on in!</h2>
        <p>Registration is open. The Space will continue to receive improvements, and you can report bugs or share suggestions at any time.</p>
        <div className="beta-cta-row"><Link className="beta-submit" to="/signup">Create your account <ArrowRight size={16}/></Link><Link className="beta-submit" to="/support">Visit the Support Desk <ArrowRight size={16}/></Link></div>
      </section>
      <footer className="beta-footer"><Globe2 size={14}/> An independent, unofficial fan community created by LYKN India Fanclub. Not affiliated with LYKN, GMMTV or their management.</footer>
    </div>
  </main>;
}
