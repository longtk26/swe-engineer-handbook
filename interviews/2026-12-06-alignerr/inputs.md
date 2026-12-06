# Back End Developer (AI Infrastructure) at Alignerr

2026-12-06 · job mode · claude

## Company information

What it does: Alignerr is a paid expert network where professionals get "paid to train AI." Coders, writers, scientists and other subject-matter experts take flexible remote projects that create and review training and evaluation data for AI models. Examples include writing prompts, testing chatbots, reviewing content and evaluating code. The site says it is "Powered by Labelbox," and Alignerr's help center says the work is done on the Labelbox platform. In practice, Alignerr is Labelbox's network for finding, vetting and paying experts.

Parent company: Labelbox is an AI data company. It is led by co-founder and CEO Manu Sharma and backed by a16z, B Capital and others. It sells to frontier AI labs and enterprises. Labelbox says more than 90% of leading US AI labs post-train and evaluate models on its platform and that it has more than 400 customers. Named customers include Walmart, Pinterest, Etsy, Peloton, Runway, Intuitive and JPL. Its case studies include Meta's GIM benchmark and a Google Cloud LLM evaluation.

Products (labelbox.com):
(1) Horizon: reinforcement-learning environments and evals for post-training models on reasoning, tool use and computer use. It includes WorldSim, which simulates enterprise apps and business data. Deterministic verifiers grade each run, and expert preference labels add a second signal.
(2) Recursion and Recursion Managed Agents: background agents for enterprises that are triggered by alerts, commits or schedules. Every run is graded, and the results feed into later runs. Pricing is per agent session hour. Labelbox launched the RL platform in June 2026, and the managed agents opened to customers in October 2026.
(3) Terra: robotics data.
(4) Alignerr: expert-written rubrics, preferences and graded assessments in law, finance, medicine, science and coding. Labelbox also offers Alignerr Connect, which lets clients hire vetted experts directly and see their assessment scores and interview transcripts.

Business model and scale: Experts are paid hourly. Alignerr.com advertises $40-120/hr for most listed roles, an average of $80/hr, more than $1M paid out weekly and 1K+ experts hired weekly. Published network sizes vary by source and date. Alignerr.com says 100K+. Labelbox said 1M+ in February 2026 and 4M+ experts in 200+ domains on its current homepage. Revenue comes from labs and enterprises that buy data, RL environments and agents. Labelbox reports more than 5x year-over-year growth and says it became profitable in 2026; both figures are self-reported. Alignerr's own headcount is small (LinkedIn says 11-50), and Labelbox's total headcount is unknown.

Tech stack: This is based on Labelbox job postings that appeared in search results, not on an engineering blog. The backend is mostly Node.js and TypeScript, with Python and some Java and Kotlin. It uses GraphQL APIs, runs on GCP with Kubernetes, and stores data in MySQL, Spanner and PostgreSQL. Messaging uses Kafka and Pub/Sub, and the stack also includes Elasticsearch. DevOps tooling includes ArgoCD, Codefresh and Datadog, and the frontend uses React, Redux and TypeScript. Go appears only rarely. Which systems this contract role would actually touch is unknown. The posting is generic, and the alignerr.com testimonial suggests that many Alignerr coding projects involve evaluating or writing code for AI training rather than working on Labelbox's production systems. It's worth asking in the interview.

How engineering works: Labelbox's blog publishes deep engineering posts. Recent ones include "Inside the RMA sandbox: where agents do their work" (Dec 2, 2026), which covers workspace isolation, separating organizations, allocating capacity and recovering files after idle compute is released. Others are "Inside Recursion Managed Agents: the architecture of reliable enterprise work" (Nov 18, 2026), "Giving agents access without giving up control" (Nov 24, 2026), which covers layered permissions and keeping credentials away from agents, and "Engineering trust in an autonomous world" (Apr 2026), which covers supply-chain security and limiting blast radius by default. The research team publishes on alignment and evaluation, for example "monitorability disposition" and branchpoint analysis. Labelbox lists SOC 2 Type II, ISO 27001, GDPR and CCPA compliance. Its open-source activity and formal engineering values are unknown from the sources I opened.

Recent news (last 12 months):
- Feb 10, 2026: Labelbox acquired Upcraft, an agentic sales-automation startup, to use AI agents to recruit, engage and support Alignerr experts.
- Jun 24, 2026: Labelbox launched Recursion, an RL platform for enterprise specialist agents.
- Oct 2026: Recursion Managed Agents launched. On Oct 14, Labelbox announced a Series E of more than $100M at a $1.25B pre-money valuation, led by Infinitum Partners with Wipro Ventures, a16z, B Capital, Tau Ventures and Snowpoint. The money goes to Horizon and Recursion.
- Nov 11, 2026: Labelbox announced a partnership with Wipro across Horizon and Recursion.
- Search snippets from aggregators also mention a legal dispute with V7 and a mid-2026 layoff. I did not verify either.

What to show interest in:
- What the work actually involves: the posting describes building production services, but alignerr.com's coding projects center on evaluating code for AI training. Asking whether this role builds Labelbox or client infrastructure, or writes and grades backend tasks for RL environments such as Horizon, shows you understand the business.
- Horizon RL environments: WorldSim builds simulated enterprise apps and business data, and deterministic verifiers grade each run. Building realistic backend services, APIs and databases that agents run multi-step tasks against, plus the verifiers that grade them, is a natural fit for a backend developer. Ask how environments get built and validated.
- Agent sandbox infrastructure: the Dec 2, 2026 post 'Inside the RMA sandbox' covers isolating workspaces, separating organizations, allocating capacity and recovering files after idle compute is released. Discuss multi-tenant isolation, Kubernetes scheduling and state persistence trade-offs.
- Security for agents: 'Giving agents access without giving up control' covers layered permissions and credentials kept in a vault, away from agents, and 'Engineering trust in an autonomous world' covers supply-chain risk and limiting blast radius. This maps to the posting's nice-to-have on authentication and authorization, so ask how contractors' code is reviewed and sandboxed.
- Scaling the expert network: Alignerr went from about 1M experts (Feb 2026) to 4M+ (current homepage), and Labelbox bought Upcraft to put AI agents into recruiting and engaging experts. Ask about the backend challenges of matching, assessment scoring and paying out more than $1M a week at that scale.
- Stack and working model: Labelbox postings point to Node.js/TypeScript and Python on GCP and Kubernetes, with Spanner, PostgreSQL, Kafka and Pub/Sub. Ask which stack contract work uses, how asynchronous code review and quality checks work across time zones, and how the hourly rate within the $20-100 range is set.

Sources:
- https://www.alignerr.com
- https://intercom.help/alignerr/en/articles/9540511-what-is-alignerr
- https://labelbox.com
- https://labelbox.com/blog
- https://labelbox.com/blog/welcoming-upcraft-to-the-labelbox-team/
- https://unite.ai/labelbox-raises-100m-plus-series-e-at-1-25b-valuation-to-advance-rl-and-ai-agents
- https://job-boards.greenhouse.io/labelbox/jobs/4380528007

## Job description

Back End Developer (AI Infrastructure) - Alignerr - Ho Chi Minh City, Vietnam (Remote). Hourly contract, 10-40 hours/week, $20/hr - $100/hr.

About The Role
What if the code you write could directly power the AI systems shaping how millions of people interact with technology? We're looking for Back End Developers in Ho Chi Minh City to design, build, and optimize the server-side systems and APIs that drive cutting-edge AI products — from data pipelines and model-serving infrastructure to scalable microservices that handle real-world traffic at scale.

This is a fully remote, flexible contract role. Whether you're a seasoned engineer looking for meaningful project work or a strong developer ready to apply your skills to AI-adjacent infrastructure, this is your chance to build things that matter.

Organization: Alignerr
Type: Hourly Contract
Location: Remote
Commitment: 10–40 hours/week

What You'll Do
- Design, develop, and maintain robust back end services, APIs, and data pipelines
- Build scalable, high-performance server-side architecture to support AI training and inference workloads
- Write clean, well-documented, and testable code following engineering best practices
- Integrate with databases, message queues, cloud services, and third-party APIs
- Optimize system performance, reliability, and scalability as usage grows
- Collaborate asynchronously with distributed teams of engineers, researchers, and product leads
- Troubleshoot production issues, conduct code reviews, and contribute to architectural decisions
- Work independently on task-based and project-based assignments on your own schedule

Who You Are
- Proficient in one or more back end languages — Python, Go, Java, Node.js, Rust, or similar
- Solid understanding of RESTful API design, microservices architecture, and distributed systems
- Experienced with relational and/or NoSQL databases (PostgreSQL, MongoDB, Redis, etc.)
- Comfortable working with cloud platforms such as AWS, GCP, or Azure
- Familiar with version control (Git), CI/CD pipelines, and containerization (Docker, Kubernetes)
- Strong problem-solving skills and the ability to debug complex systems independently
- Self-motivated, reliable, and effective when working asynchronously without close supervision
- Clear communicator who can document decisions and collaborate across time zones

Nice to Have
- Experience building infrastructure for machine learning or AI systems
- Familiarity with data processing frameworks (Apache Kafka, Spark, Airflow, or similar)
- Background in performance optimization, caching strategies, or high-throughput systems
- Knowledge of authentication, authorization, and security best practices
- Experience with serverless architectures or event-driven design patterns
- Contributions to open-source projects or a strong portfolio of personal/professional work
