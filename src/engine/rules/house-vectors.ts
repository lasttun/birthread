import type { HouseNumber } from '../../types/chart';

export interface HouseVectorRule {
  ruleId: string;
  fromHouse: HouseNumber;
  toHouse: HouseNumber;
  headline: string;
  coreThesis: string;
  practicalGuidance: string;
}

type VectorTuple = [headline: string, coreThesis: string, practicalGuidance: string];

/**
 * 144 Authentic Siamese Whole-Sign House-Lordship Vectors (Acharn Chian Bangbon Lineage):
 * "Houses tell the story. Planets show the motion."
 * Matrix[fromHouse][toHouse] = [headline, coreThesis, practicalGuidance]
 */
const VECTOR_MATRIX: Record<HouseNumber, Record<HouseNumber, VectorTuple>> = {
  1: {
    1: ['Self-anchored autonomy', 'Your identity stays rooted in direct self-determination; you operate best when you own the entire direction yourself.', 'Back your own judgment early rather than diluting your focus through committees.'],
    2: ['Identity tied to tangible value', 'Your sense of self develops through earning power, resource stewardship, and turning personal skill into reliable cash flow.', 'Build clear financial benchmarks so your confidence rests on measurable value.'],
    3: ['Restless communicator and connector', 'You discover who you are through writing, conversation, peer networks, and rapid local movement.', 'Keep publishing, pitching, and circulating among sharp peers.'],
    4: ['Grounded in roots and sanctuary', 'Your drive gravitates toward family legacy, real estate, inner stability, and building a lasting private foundation.', 'Invest in a calm, orderly home base—your external ambition scales from there.'],
    5: ['Builder of original ventures', 'You feel most alive when initiating new projects, taking calculated creative bets, or mentoring younger minds.', 'Always keep one original creation in motion rather than only maintaining others’ systems.'],
    6: ['Forged through hard problems', 'Your character sharpens in competitive, high-friction environments where resilience, craft, and daily discipline decide the outcome.', 'Choose difficult, meaningful problems rather than chasing effortless comfort.'],
    7: ['Mirrored through key alliances', 'Your trajectory moves forward through one-on-one partnerships, key clients, and committed deals.', 'Spell out scope and exit rules before kickoff. Vague handshakes cost you twice the energy later.'],
    8: ['Strategic depth and reinvention', 'You gravitate toward behind-the-scenes research, crisis turnaround, shared assets, or cross-border reinvention.', 'Embrace periodic career and personal pivots instead of clinging to expired roles.'],
    9: ['Guided by long-range philosophy', 'Your identity expands through higher learning, ethics, publishing, and big-picture international horizons.', 'Anchor daily choices to a durable worldview and seek mentors who think in decades.'],
    10: ['Defined by visible craft and authority', 'You are wired for public responsibility, leadership, and building a reputation that speaks for itself.', 'Focus on flagship work that compounds your standing year after year.'],
    11: ['Leveraged through networks and gains', 'Your natural path leads toward scalable audiences, influential circles, and compounding upside.', 'Design systems and alliances that multiply your reach beyond solo hours.'],
    12: ['Quiet power and global reach', 'You operate most effectively behind the scenes, in deep solo focus, or across remote and international arenas.', 'Guard regular offline recharge so quiet insight turns into strategic advantage.'],
  },
  2: {
    1: ['Self-generated earning power', 'Money and resources follow your personal initiative and direct reputation—you are your own primary asset.', 'Price your personal expertise confidently instead of undercharging out of habit.'],
    2: ['Steady, self-sustaining treasury', 'Financial flow stays durable and predictable when managed with disciplined compounding and clear reserves.', 'Automate savings and treat cash reserves as non-negotiable infrastructure.'],
    3: ['Monetizing voice and networks', 'Income grows through communication, sales, writing, media, brokerage, and active peer exchange.', 'Turn everyday conversations and written ideas into repeatable commercial channels.'],
    4: ['Wealth anchored in property and base', 'Resources accumulate best through real estate, family enterprise, domestic assets, and patient capital.', 'Convert volatile earnings into durable physical or foundational assets over time.'],
    5: ['Income from creation and bold bets', 'Earning potential rises through original IP, speculative ventures, entertainment, teaching, or product launches.', 'Ring-fence speculative capital so creative bets never threaten core stability.'],
    6: ['Earned through service and problem-solving', 'Cash flow comes reliably from fixing messy operational issues, health/legal craft, or structured debt management.', 'Build airtight invoicing and operational buffers—your money rewards consistency.'],
    7: ['Resources linked to partners and contracts', 'Financial momentum flows through client retainers, business partnerships, or marriage/joint ventures.', 'Put financial terms in writing before launching any joint undertaking.'],
    8: ['Shared capital, inheritance, and pivots', 'Wealth arrives in non-linear waves—through joint funds, royalties, tax/insurance strategy, or deep restructuring.', 'Keep emergency liquidity ready so sudden shifts become buying opportunities.'],
    9: ['Prosperity through expertise and global reach', 'Money follows higher education, consulting, publishing, ethical authority, and cross-border commerce.', 'Invest continuously in rare credentials and long-horizon intellectual capital.'],
    10: ['Career status drives income', 'Your financial ceiling rises directly with your public authority, executive role, and professional standing.', 'Prioritize high-trust leadership roles over quick, low-status side cash.'],
    11: ['Compounding gains and scalable upside', 'Your resource structure naturally feeds into high-leverage returns, community monetization, and long-term upside.', 'Build recurring revenue or equity stakes rather than trading hours linearly.'],
    12: ['Unseen channels and cross-border flow', 'Income may come from remote, international, or behind-the-scenes work—but unmonitored leaks drain reserves quietly.', 'Audit subscriptions, hidden fees, and impulsive generosity every quarter.'],
  },
  3: {
    1: ['Self-driven communicator', 'Your voice, curiosity, and daily agility are inseparable from your personal presence.', 'Use writing and direct conversation as your primary tools of leadership.'],
    2: ['Negotiation and commercial speech', 'Your communication skills directly shape your earning power through persuasion, pitching, and trade.', 'Refine concise, high-value messaging that translates skill into revenue.'],
    3: ['Strong peer momentum and craft', 'Daily execution, sibling/peer ties, and hands-on skills run smoothly with natural self-reliance.', 'Stay consistent with small daily output—volume compounds your craft.'],
    4: ['Communication rooted in home and heritage', 'Ideas and local networks support family matters, property dealings, and building a secure base.', 'Keep important family and property discussions transparent and documented.'],
    5: ['Storytelling and creative outreach', 'Your voice shines in teaching, marketing, creative direction, and playful intellectual exchange.', 'Launch newsletters, workshops, or prototypes where your curiosity can attract collaborators.'],
    6: ['Sharp tactical problem-solver', 'Daily communication thrives in debate, troubleshooting, legal/technical precision, and competitive negotiation.', 'Channel sharp analysis into solving operational bottlenecks rather than petty arguments.'],
    7: ['Dialogue that seals alliances', 'Networking and communication directly bring key partners, clients, and contractual opportunities.', 'Follow up consistently—one well-timed message often unlocks a major partnership.'],
    8: ['Investigative and confidential reach', 'You excel at research, private negotiation, crisis messaging, and uncovering what others miss.', 'Keep sensitive plans confidential until execution is locked in.'],
    9: ['Publishing, teaching, and wide horizons', 'Your ideas naturally scale into articles, books, travel, and cross-cultural intellectual influence.', 'Step back from local chatter to publish work with lasting shelf life.'],
    10: ['Voice as public authority', 'Media presence, speaking, and strategic communication elevate your career reputation.', 'Treat every public presentation or memo as an artifact of your leadership.'],
    11: ['Viral reach and collaborative leverage', 'Your peer circle expands into influential communities that generate tangible rewards and referrals.', 'Curate high-trust rooms where peers actively share opportunities.'],
    12: ['Quiet writing and international ties', 'Your strongest thinking happens privately, asynchronously, or across foreign networks.', 'Protect quiet mornings for deep writing before opening daily messages.'],
  },
  4: {
    1: ['Self-made foundation', 'Your emotional security and long-term base depend on your own steady presence and initiative.', 'Build routines that keep you grounded even when external projects move fast.'],
    2: ['Family assets supporting wealth', 'Property, heritage, or a stable domestic base directly strengthens your financial reserves.', 'Leverage foundational assets prudently rather than letting equity sit idle.'],
    3: ['Local ties and mobile base', 'Home life and foundational stability stay active through neighborhood networks, siblings, or short-distance enterprise.', 'Maintain clear boundaries between family favors and daily business logistics.'],
    4: ['Deeply rooted sanctuary', 'An enduring anchor of home, land, emotional calm, and family continuity.', 'Honor your need for a private, restorative environment—it fuels every other arena.'],
    5: ['Legacy through creativity and children', 'Your foundation expresses itself through family warmth, creative studios, hospitality, or generational ventures.', 'Blend long-term stability with playful creative spaces at home.'],
    6: ['Foundation built by overcoming friction', 'Domestic stability or property matters require patience, maintenance discipline, and resolving inherited duties.', 'Handle property, legal, and health upkeep proactively before small cracks widen.'],
    7: ['Home and stability shaped by partnership', 'Your sense of settlement and domestic peace intertwines closely with your spouse or key business partner.', 'Align early on living standards, geography, and shared domestic responsibilities.'],
    8: ['Transforming roots and ancestral ties', 'You may relocate far from your birthplace, renovate old structures, or transform inherited patterns.', 'Treat residential or family transitions as deliberate upgrades rather than disruptions.'],
    9: ['Philosophical and international roots', 'Your sanctuary is tied to learning, ethical tradition, or establishing a second base abroad.', 'Create a home environment stocked with books, quiet reflection, and global perspective.'],
    10: ['Private foundation backs public status', 'Real estate, family backing, or inner emotional composure underpins your visible career climb.', 'Never sacrifice foundational health and rest just to chase short-term applause.'],
    11: ['Assets and home bring steady gains', 'Property, family goodwill, and grounded operations generate reliable long-term returns.', 'Use your home or base as a calm hub for trusted community gatherings.'],
    12: ['Sanctuary in solitude or distant lands', 'True peace comes away from noise—through remote retreats, foreign living, or quiet spiritual grounding.', 'Designate a distraction-free private space where the outside world cannot intrude.'],
  },
  5: {
    1: ['Born creator and self-starter', 'Your creative spark and willingness to take smart risks define how you move through the world.', 'Always keep ownership in at least one project that reflects your personal taste.'],
    2: ['Monetizing originality and IP', 'Creative ventures, investments, or mentorship directly build personal wealth and tangible value.', 'Package your creative output into products or repeatable intellectual property.'],
    3: ['Playful communicator and prototype builder', 'Ideas turn rapidly into drafts, campaigns, social buzz, and collaborative experiments.', 'Ship small creative iterations quickly and refine them from real feedback.'],
    4: ['Creative pride in home and legacy', 'Passion projects center on design, family life, hospitality, or building tangible things from scratch.', 'Bring craftsmanship and warmth into your domestic and foundational projects.'],
    5: ['Pure creative sovereignty', 'High vitality for invention, romance, mentorship, and bold self-expression.', 'Protect dedicated studio or deep-build hours from routine administrative clutter.'],
    6: ['Turning messy friction into invention', 'Your best ideas emerge while fixing real-world problems, though speculative shortcuts carry extra risk.', 'Test creative or investment bets with strict downside caps before scaling.'],
    7: ['Romance and venture tied to partners', 'Creative projects and personal joy thrive in tandem with a stimulating partner or co-founder.', 'Keep romance and creative collaborations fresh through shared projects.'],
    8: ['Deep, high-stakes reinvention', 'Creative instincts gravitate toward research, turnaround investing, psychology, and taboo or complex themes.', 'Separate emotional attachment from risky bets; rely on deep due diligence.'],
    9: ['Wisdom-driven creation and teaching', 'Projects flourish in publishing, education, design philosophy, and cross-cultural ventures.', 'Aim your creative work at timeless questions rather than fleeting trends.'],
    10: ['Creative signature becomes career mark', 'Your original projects and strategic bets elevate directly into public recognition and leadership.', 'Put your name behind flagship creations rather than staying an invisible contractor.'],
    11: ['High-upside ventures and audience love', 'Original ideas attract communities, sponsors, and compounding financial rewards.', 'Build distribution alongside creation so good ideas reach the scale they deserve.'],
    12: ['Private studio and quiet inspiration', 'Your finest inventions are conceived in solitude, behind the scenes, or for international markets.', 'Guard early-stage ideas quietly until they are sturdy enough for public critique.'],
  },
  6: {
    1: ['Self-reliant problem-solver', 'Challenges land directly on your shoulders, building uncommon toughness, self-discipline, and tactical skill.', 'Treat obstacles as strength training while guarding against overworking yourself.'],
    2: ['Turning friction into cash flow', 'Solving debt, operational disorder, or client pain points becomes a dependable source of income.', 'Maintain clean bookkeeping and never mix personal cash with risky obligations.'],
    3: ['Winning through sharp dialogue and hustle', 'Daily grit, persistent negotiation, and peer coordination let you outwork slower competitors.', 'Use calm, factual communication during disputes—precision beats volume.'],
    4: ['Resolving foundational and property hurdles', 'You build lasting security by patiently repairing family, legal, or property complexities.', 'Keep home maintenance, contracts, and health routines systematic rather than reactive.'],
    5: ['Competitive edge in strategy and craft', 'Friction pushes you to refine creative output, out-strategize rivals, and discipline risky impulses.', 'Channel competitive drive into craft benchmarks rather than impulsive speculation.'],
    6: ['Mastery over rivals and daily systems', 'Strong resilience against setbacks, health issues, and opposition when daily habits stay structured.', 'Stick to consistent health, sleep, and workflow checklists—they make you unbeatable.'],
    7: ['Partnerships forged through shared trials', 'Client work and close relationships involve negotiation, service, or resolving practical differences together.', 'Choose partners with high operational integrity and clear conflict-resolution habits.'],
    8: ['Transmuting crisis into deep strategy', 'When friction meets transformation, sudden obstacles force breakthroughs and clear out dead weight.', 'Act decisively on lingering debts or stale commitments before they compound.'],
    9: ['Ethics and wisdom dissolve obstacles', 'Higher perspective, legal clarity, and trusted mentors help you turn adversity into advancement.', 'Seek principled counsel whenever a complex dispute or compliance issue appears.'],
    10: ['Career authority earned in the trenches', 'Professional respect comes from tackling thankless, high-stakes problems others avoid.', 'Document your turnaround wins clearly so your problem-solving builds executive reputation.'],
    11: ['Winning rewards through competitive mastery', 'Overcoming bottlenecks and serving tough markets yields strong financial and network upside.', 'Price high-complexity problem solving at a premium rather than discounting your effort.'],
    12: ['Quiet endurance and strategic retreat', 'Hidden competition or fatigue dissolves when you work behind the scenes and prioritize recovery.', 'Spot silent stress triggers early and step back before minor friction escalates.'],
  },
  7: {
    1: ['Partnership shaped around your identity', 'Committed relationships and key clients gravitate toward you, mirroring your own confidence and clarity.', 'Know your own non-negotiables first so partnerships reinforce rather than blur your identity.'],
    2: ['Alliances tied to shared prosperity', 'Marriage, retainers, and business partnerships strongly influence your financial habits and net worth.', 'Review financial alignment and spending philosophies openly with key partners.'],
    3: ['Partner through dialogue and peers', 'Close allies and romantic ties emerge through conversation, travel, referrals, and shared curiosity.', 'Keep communication active and direct—unspoken assumptions are the main friction point.'],
    4: ['Grounded, domestic partnership', 'Relationships center on building a secure home, mutual loyalty, and long-term emotional shelter.', 'Invest quality time at home; domestic peace directly strengthens your external alliances.'],
    5: ['Spark, romance, and co-creation', 'Partnerships thrive on shared creativity, warmth, mutual admiration, and building ventures together.', 'Keep making space for joy and shared projects rather than reducing bonds to logistics.'],
    6: ['Alliances tested by daily friction', 'Partnerships require patience around schedules, differing work styles, or practical obligations.', 'Write down roles and expectations clearly so daily duties never turn into resentment.'],
    7: ['Strong, self-balancing alliances', 'Committed bonds and contracts stand on steady footing when both sides bring equal maturity.', 'Honor mutual autonomy alongside loyalty for durable long-term partnerships.'],
    8: ['Deep, transformative bonds', 'Relationships pull you into profound psychological trust, shared finances, or cross-cultural life shifts.', 'Practice radical honesty around money and vulnerability so depth builds trust, not drama.'],
    9: ['Partnerships expanding your worldview', 'Key allies or romantic partners may come from different cultures, higher education, or shared purpose.', 'Grow together intellectually and align around a shared philosophy of life.'],
    10: ['Power couples and public alliances', 'Partnerships directly elevate your professional reputation, business reach, and public standing.', 'Partner with people whose standards match your long-term career integrity.'],
    11: ['High-leverage, rewarding alliances', 'Key partners, clients, and collaborators bring genuine goodwill, network access, and shared gains.', 'Build win-win incentive structures where your allies prosper alongside you.'],
    12: ['Private, distant, or unconventional bonds', 'Partnerships may involve cross-border distance, behind-the-scenes support, or deep spiritual privacy.', 'Maintain explicit communication rhythms across distance and protect relationship privacy.'],
  },
  8: {
    1: ['Self-reinvention and hidden depth', 'Life pushes you to shed outdated identities and build quiet, unshakeable self-mastery.', 'Treat major transitions as deliberate upgrades—stay calm when others panic.'],
    2: ['Non-linear wealth and shared capital', 'Resources shift through restructuring, royalties, joint assets, or turning volatility into margin.', 'Keep cash buffers and diversify income so transitions never force rushed financial moves.'],
    3: ['Uncovering hidden patterns through inquiry', 'Research, investigative communication, and sharp questioning uncover leverage others overlook.', 'Verify rumors with primary evidence before acting or speaking on sensitive facts.'],
    4: ['Reshaping roots and deep security', 'Family traditions, property, or inner emotional habits undergo periodic, cleansing transformation.', 'Let go of inherited patterns that no longer fit the life you are building.'],
    5: ['Deep creative and strategic risk-taking', 'Originality thrives in complex research, turnaround bets, psychology, and unconventional expression.', 'Use disciplined position sizing whenever venturing into high-variance creative bets.'],
    6: ['Crisis alchemy and resilience', 'Facing stubborn debts, health shifts, or rivals forces complete operational renewal.', 'Simplify complex obligations immediately when warning signs appear.'],
    7: ['Transformative alliances and shared stakes', 'Close partners trigger deep personal evolution and require transparent handling of joint resources.', 'Establish crisp exit, equity, and trust clauses in shared partnerships.'],
    8: ['Uncommon composure in deep change', 'Strong natural immunity during upheaval—you navigate crises, research, and transitions with poise.', 'Trust your capacity to rebuild cleanly whenever a chapter closes.'],
    9: ['Philosophy forged through experience', 'Deep life changes ripen into hard-won wisdom, foreign horizons, and mature spiritual insight.', 'Turn personal turning points into structured principles that guide your next decade.'],
    10: ['Career authority via turnaround mastery', 'Professional recognition grows from transforming failing systems, crisis leadership, or deep specialization.', 'Position yourself in complex, high-barrier domains where shallow competitors cannot follow.'],
    11: ['Hidden leverage and unexpected windfalls', 'Long-term rewards emerge from deep research, strategic equity, or patient positioning during shifts.', 'Stay patient during quiet build phases—compounding often arrives suddenly after deep work.'],
    12: ['Total release and behind-the-scenes insight', 'Closure of old cycles frees up profound intuition, remote reach, and quiet strategic renewal.', 'Protect sleep, mental hygiene, and unhurried reflection during major life pivots.'],
  },
  9: {
    1: ['Principled, forward-looking identity', 'Your path is guided by clear ethics, continuous learning, and a strong personal sense of calling.', 'Lead with integrity—your long-term credibility is your sharpest edge.'],
    2: ['Prosperity aligned with wisdom', 'Higher learning, advisory skill, and principled reputation translate steadily into financial security.', 'Charge fairly for deep expertise rather than giving away strategic counsel casually.'],
    3: ['Publishing, teaching, and wide networks', 'Big-picture ideas flow easily into crisp writing, talks, and cross-border conversations.', 'Distill complex principles into accessible frameworks your peers can apply immediately.'],
    4: ['Ethical roots and cultured sanctuary', 'A strong philosophical foundation enriches your home life, heritage, and emotional steadiness.', 'Pass on enduring values and calm judgment within your family and home circle.'],
    5: ['Inspired creation and mentorship', 'Visionary thinking fuels original projects, teaching, and high-integrity creative leadership.', 'Mentor emerging talent—teaching sharpens your own mastery.'],
    6: ['Wisdom tested in practical service', 'High ideals must prove themselves through daily discipline, problem-solving, and humble execution.', 'Bridge big-picture vision with grounded operational checklists.'],
    7: ['Purpose-driven alliances', 'Key partners and clients share your worldview, intellectual standards, or international outlook.', 'Choose collaborators who respect long-term ethics over short-term shortcuts.'],
    8: ['Deep inquiry and philosophical renewal', 'Beliefs evolve through real-world trials, deep research, and cross-cultural immersion.', 'Stay intellectually humble and update your mental models when evidence demands it.'],
    9: ['Strong fortune, mentors, and horizon', 'Clear alignment with higher education, global reach, supportive mentors, and upward momentum.', 'Think in multi-year arcs and say yes to opportunities that widen your frontier.'],
    10: ['Authority grounded in expertise and trust', 'Public leadership rises naturally from credibility, advisory depth, and principled execution.', 'Build a body of public work that establishes you as a trusted voice in your field.'],
    11: ['Vision attracts allies and gains', 'Big-picture missions draw influential backers, global communities, and compounding upside.', 'Articulate your mission clearly so aligned people know how to support and join you.'],
    12: ['Quiet contemplation and global reach', 'Wisdom matures through solitude, international journeys, and behind-the-scenes research.', 'Make regular time for quiet study away from daily noise.'],
  },
  10: {
    1: ['Self-made career authority', 'Your work ethic and personal presence are inseparable—you advance fastest when you own the helm.', 'Step into visible accountability rather than hiding behind safe supporting roles.'],
    2: ['Work engineered for tangible wealth', 'Career moves focus pragmatically on pricing power, revenue reliability, and building assets.', 'Tie career effort directly to measurable financial leverage, not just busyness.'],
    3: ['Career driven by voice and agility', 'Success flows through communication, sales, media, negotiation, and rapid peer coordination.', 'Keep your distribution channels sharp—great work needs clear articulation.'],
    4: ['Career anchored in stability and assets', 'Professional growth builds around real estate, operations, family enterprise, or steady institutions.', 'Build durable internal infrastructure before chasing rapid public expansion.'],
    5: ['Creative leadership and original craft', 'Career standing grows through original products, strategic bets, teaching, or creative direction.', 'Protect time for signature creative work that differentiates you from generic operators.'],
    6: ['Reputation earned by solving hard problems', 'You rise through operational grit, fixing crises, and outlasting competitors in tough arenas.', 'Choose high-difficulty roles with clear metrics while pacing against burnout.'],
    7: ['Career scaled through clients and partners', 'Professional authority flourishes in consulting, partnerships, deal-making, and public alliances.', 'Curate strong co-founders and client relationships with aligned incentives.'],
    8: ['Executive turnaround and specialist depth', 'Career pivots or behind-the-scenes strategy define your rise—often in research, finance, or restructuring.', 'Embrace reinvention across career chapters instead of fearing industry shifts.'],
    9: ['Advisory, global, and principled leadership', 'Your career expands through teaching, publishing, international roles, and high-trust mentorship.', 'Align your professional brand with long-term integrity and specialized knowledge.'],
    10: ['Peak career sovereignty and craft', 'Natural command over your profession—consistent output builds unmistakable authority over time.', 'Commit deeply to one core craft long enough for reputation to compound.'],
    11: ['Career plugged directly into leverage', 'Your work naturally attracts supportive networks, scalable rewards, and high-leverage outcomes.', 'Build platforms, teams, or products that multiply the impact of your leadership.'],
    12: ['Behind-the-scenes, remote, or global work', 'Your best professional impact happens internationally, remotely, or as the quiet architect behind leaders.', 'Target global or asynchronous markets where deep focus outperforms office politics.'],
  },
  11: {
    1: ['Self-directed upside and magnetism', 'Opportunities, allies, and compounding rewards naturally gravitate toward your personal initiative.', 'Stay proactive in setting ambitious targets—your personal drive unlocks leverage.'],
    2: ['Gains convert directly into net worth', 'Network upside and long-term rewards flow cleanly into personal savings and durable wealth.', 'Route windfalls straight into structured reserves and productive assets.'],
    3: ['Network leverage through peers and media', 'Referrals, communities, and communication channels repeatedly open profitable doors.', 'Maintain warm, generous ties with peers—your network compounds quietly over years.'],
    4: ['Gains anchored in assets and home', 'Long-term rewards stabilize your family foundation, property holdings, and inner peace.', 'Use milestone gains to fortify your personal base and reduce fixed fragility.'],
    5: ['Rewards from bold creations and ventures', 'Upside arrives through original projects, equity bets, creative audiences, and mentorship.', 'Pair creative enthusiasm with disciplined execution so sparks turn into lasting gains.'],
    6: ['Gains earned after resolving bottlenecks', 'Rewards require clearing operational friction, navigating competition, and persistent follow-through.', 'Expect a warm-up curve on new goals—keep refining systems until momentum locks in.'],
    7: ['Prosperity through key partnerships', 'Influential allies, clients, or your life partner act as catalysts for long-term upside.', 'Share credit and upside generously with the partners who help scale your work.'],
    8: ['Unexpected gains from deep shifts', 'Rewards emerge through long-horizon equity, research insights, or navigating market transitions.', 'Stay patient through quiet gestation periods—breakthrough payoffs rarely arrive linearly.'],
    9: ['High-integrity backing and global upside', 'Mentors, institutions, and cross-border horizons amplify your long-term goals and fortune.', 'Keep your circle around principled, ambitious thinkers who raise your standards.'],
    10: ['Reputation and gains reinforce each other', 'Public career wins expand your network, and supportive circles lift your professional standing.', 'Leverage professional visibility to rally allies around bigger long-term missions.'],
    11: ['Compounding abundance and reach', 'Strong alignment between goals, community support, and sustained financial upside.', 'Think bigger on distribution—your structure rewards scale and long-term consistency.'],
    12: ['Quiet gains and cross-border communities', 'Upside arrives from global, remote, or discreet channels—watch against silent leakage.', 'Track where time and money leak quietly after big wins so gains stay intact.'],
  },
  12: {
    1: ['Private, intuitive, and self-contained', 'You need regular solitude to hear your own compass clearly and often thrive outside conventional molds.', 'Design your lifestyle around deep focus and cross-border flexibility.'],
    2: ['Hidden channels around money', 'Resources move through remote or international work, yet unbudgeted expenses can slip away quietly.', 'Automate savings on payday and keep a clear ledger for discretionary outflow.'],
    3: ['Quiet preparation and selective speech', 'You do your best thinking behind the scenes and benefit from deliberate, well-timed communication.', 'Journal or draft privately before committing to fast public debates.'],
    4: ['Sanctuary away from the crowd', 'Home life or inner peace flourishes in quiet surroundings, retreats, or distant locations.', 'Protect your private living space from excessive noise and uninvited obligations.'],
    5: ['Incubating ideas in private', 'Creative inspiration flows in solitude, though speculative risks require extra transparency.', 'Finish prototypes quietly before unveiling them, and avoid opaque financial bets.'],
    6: ['Dissolving hidden friction quietly', 'Behind-the-scenes preparation and quiet persistence neutralize obstacles without public drama.', 'Address subtle health, fatigue, or compliance details before they surface publicly.'],
    7: ['Private or cross-border partnerships', 'Relationships and key alliances benefit from mutual respect for space, discretion, or global ties.', 'Keep expectations explicit in long-distance or private agreements.'],
    8: ['Deep intuition and complete renewal', 'Solitude and transition clear away outdated burdens, sharpening your strategic foresight.', 'Use quiet transition phases for deep study and deliberate restructuring.'],
    9: ['Spiritual wisdom and global horizons', 'Quiet contemplation, foreign study, and ethical reflection bring deep clarity and peace.', 'Make annual space for travel, deep reading, or mentorship outside your usual bubble.'],
    10: ['Quiet architect behind major work', 'Career strength shines in research, international work, strategy, or behind-the-scenes leadership.', 'Target roles measured by deep outcomes rather than constant public spotlight.'],
    11: ['Remote leverage and discreet upside', 'Gains flow from international audiences, niche communities, or behind-the-scenes royalties.', 'Build automated systems that generate upside without demanding constant social visibility.'],
    12: ['Mastery of solitude and unseen cycles', 'High resilience in private research, healing, global logistics, and deep recharge cycles.', 'Respect your energy rhythm—strategic rest is your competitive advantage, not laziness.'],
  },
};

export const HOUSE_VECTORS: Record<string, HouseVectorRule> = (() => {
  const map: Record<string, HouseVectorRule> = {};
  for (let f = 1; f <= 12; f++) {
    for (let t = 1; t <= 12; t++) {
      const fromHouse = f as HouseNumber;
      const toHouse = t as HouseNumber;
      const [headline, coreThesis, practicalGuidance] = VECTOR_MATRIX[fromHouse][toHouse];
      const ruleId = `RULE_L${fromHouse}_IN_H${toHouse}`;
      map[ruleId] = {
        ruleId,
        fromHouse,
        toHouse,
        headline,
        coreThesis,
        practicalGuidance,
      };
    }
  }
  return map;
})();

export function getHouseVectorRule(
  fromHouse: HouseNumber,
  toHouse: HouseNumber
): HouseVectorRule {
  return HOUSE_VECTORS[`RULE_L${fromHouse}_IN_H${toHouse}`];
}
