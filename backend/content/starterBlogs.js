/*
 * The first set of articles on the blog. They are added to an empty site once
 * (see services/starterBlogs.service.js) and can then be edited from the admin panel.
 */
export const STARTER_BLOGS = [
  {
    slug: "first-it-job-for-freshers-india",
    title: "Getting Your First IT Job in India: A Practical Plan for Freshers",
    category: "Job Search",
    tags: ["IT Jobs", "Freshers", "Job Search"],
    focusKeyword: "first IT job for freshers",
    metaTitle: "First IT Job for Freshers in India: A Practical Plan",
    excerpt: "Sending the same resume to 300 openings rarely works. Here is a tighter plan: pick one role, build proof, apply in small batches and fix whatever is failing.",
    content: `
<p>Most freshers do not struggle because there are no openings. They struggle because their application looks exactly like the other four hundred in the queue: the same college project, the same list of ten technologies, the same objective line about "seeking a challenging position".</p>
<p>You cannot control how many people apply. You can control how easy it is to say yes to you.</p>

<h2>Pick one role before you pick one more course</h2>
<p>"Any IT job" is the hardest thing to search for. A recruiter hiring a QA engineer wants to see testing. A recruiter hiring a front end developer wants to see interfaces. A resume that tries to cover both convinces neither.</p>
<p>Choose one target for the next three months. If you are unsure, spend a weekend on each of two options and notice which one you kept working on after you planned to stop.</p>

<h2>Build two pieces of proof, not seven tutorials</h2>
<p>Two projects you understand completely will carry you further than seven you copied from a video. A good fresher project has:</p>
<ul>
<li>a problem you can explain in one sentence,</li>
<li>a live link or a short screen recording,</li>
<li>a README that says what it does, how to run it and what you would improve,</li>
<li>at least one thing that went wrong and how you fixed it.</li>
</ul>
<p>That last point matters most in interviews. People who built something always have a story about a bug. People who copied it do not.</p>

<h2>Treat fundamentals as the entry ticket</h2>
<p>For most entry level technical roles, expect questions on one programming language, basic data structures, SQL, how a web request travels from browser to server, and version control with Git. Depth in these beats a long list of frameworks you have opened once.</p>

<h2>Apply in batches you can review</h2>
<p>Send ten to fifteen applications a week and keep a simple sheet: company, role, date, resume version, response. After three weeks the pattern tells you where the problem is.</p>
<ul>
<li><strong>No calls at all:</strong> the resume or the choice of roles is the issue.</li>
<li><strong>Calls but no technical round:</strong> work on how you describe yourself in the first five minutes.</li>
<li><strong>Technical rounds that end there:</strong> note every question you could not answer and study those first.</li>
</ul>

<h2>Use more than one door</h2>
<p>Job portals are one door. Company career pages, campus alumni, former interns from your college and local tech meetups are others. When you ask someone for a referral, make it easy: share the exact job link, your resume and two lines on why you fit. "Please help me get a job" gets silence. "I applied for this QA trainee role, here is the project where I wrote 40 test cases" gets a reply far more often.</p>

<h2>Stay away from paid job offers</h2>
<p>A genuine employer does not ask you to pay for an interview, an offer letter, training that guarantees placement, or a "refundable" laptop deposit. Check that the email comes from the company's own domain, and look up the opening on the official career page before sharing any document.</p>

<h2>Your next seven days</h2>
<ul>
<li>Write down your one target role.</li>
<li>Clean up your best project and record a two minute walkthrough.</li>
<li>Rewrite your resume around that role.</li>
<li>Shortlist fifteen openings and apply to the five closest matches first.</li>
</ul>
<p>Small, reviewed batches feel slower than mass applying. They teach you something every week, which mass applying never does.</p>
`
  },
  {
    slug: "how-to-choose-it-career-path",
    title: "Developer, Tester, Support, Data or DevOps: How to Choose Your IT Path",
    category: "Career Growth",
    tags: ["IT Jobs", "Career Path", "Skills"],
    focusKeyword: "choose IT career path",
    metaTitle: "How to Choose an IT Career Path: Five Roles Compared",
    excerpt: "Every IT role asks for a different temperament. A plain comparison of what you do all day, what to learn first and where each path usually leads.",
    content: `
<p>Students often pick a career path from a salary screenshot. A year later they discover they dislike what the job involves from morning to evening. Pay differs between companies far more than it differs between the paths themselves, so start with the daily work.</p>

<h2>Software development</h2>
<p><strong>The day:</strong> reading existing code, building features, fixing bugs, reviewing other people's changes.</p>
<p><strong>Suits you if</strong> you can sit with one problem for hours without getting irritated.</p>
<p><strong>Learn first:</strong> one language properly, data structures, databases, Git, and one framework used in the jobs you see around you.</p>
<p><strong>Grows into:</strong> senior engineer, architect, engineering manager.</p>

<h2>Quality assurance and testing</h2>
<p><strong>The day:</strong> understanding requirements, writing test cases, finding the case nobody thought about, automating repeat checks.</p>
<p><strong>Suits you if</strong> you naturally ask "what happens if I do this instead?"</p>
<p><strong>Learn first:</strong> test design, bug reporting, SQL, API testing, then an automation tool such as Selenium or Playwright.</p>
<p><strong>Grows into:</strong> automation engineer, test lead, quality manager.</p>

<h2>Technical support and operations</h2>
<p><strong>The day:</strong> handling tickets, reading logs, calming frustrated users, escalating with useful detail. Shifts are common.</p>
<p><strong>Suits you if</strong> you explain things patiently and enjoy tracing a fault to its source.</p>
<p><strong>Learn first:</strong> operating systems, networking basics, SQL and clear written English.</p>
<p><strong>Grows into:</strong> system administration, cloud operations, site reliability. It is a real starting point, provided you keep learning scripting and do not stay at ticket handling.</p>

<h2>Data analysis</h2>
<p><strong>The day:</strong> cleaning messy data, writing queries, building reports, explaining what a number does and does not mean.</p>
<p><strong>Suits you if</strong> you question figures before you believe them.</p>
<p><strong>Learn first:</strong> Excel to a serious level, SQL, one visualisation tool, basic statistics, then Python.</p>
<p><strong>Grows into:</strong> analytics lead, data engineer, data scientist, product analyst.</p>

<h2>DevOps and cloud</h2>
<p><strong>The day:</strong> automating deployments, watching systems, cutting cloud waste, responding when something breaks at an awkward hour.</p>
<p><strong>Suits you if</strong> you hate doing the same manual step twice.</p>
<p><strong>Learn first:</strong> Linux, networking, scripting, containers, one cloud provider, a CI pipeline.</p>
<p><strong>Grows into:</strong> platform engineering, reliability, cloud architecture. Many people arrive here after a year or two in development or operations.</p>

<h2>A two week test before you commit</h2>
<ul>
<li>Read twenty job descriptions for the role in the city you want. List the skills that appear again and again.</li>
<li>Do one small task from the real job: write test cases for a login page, or analyse a public dataset, or deploy a simple site.</li>
<li>Speak to one person who has done the job for at least a year. Ask what they dislike.</li>
</ul>
<p>If the dislikes sound tolerable and the small task held your attention, you have enough to start. Paths in IT are not sealed. Testers become developers, support engineers move to cloud, analysts move to product. What stays with you is the habit of finishing what you start.</p>
`
  },
  {
    slug: "how-to-write-a-resume-that-gets-shortlisted",
    title: "How to Write a Resume That Gets Shortlisted, Section by Section",
    category: "Resume Writing",
    tags: ["Resume", "Freshers", "Experienced"],
    focusKeyword: "resume that gets shortlisted",
    metaTitle: "Write a Resume That Gets Shortlisted: Section by Section",
    excerpt: "A recruiter should know your role, level and strongest evidence from the top third of page one. Here is how to build each section so that happens.",
    content: `
<p>Think of the first reading of your resume as a sorting exercise. The reader is not studying you yet. They are deciding which pile you go into. The top third of the first page does most of that work, so it should answer three questions: what do you do, at what level, and why should anyone believe it?</p>

<h2>Header</h2>
<p>Name, phone number, a sensible email address, city, LinkedIn, and GitHub or portfolio if relevant. In most private sector applications you can leave out your full postal address, date of birth, marital status, father's name and photograph, unless the employer asks for them.</p>

<h2>Summary</h2>
<p>Three lines at most. Compare these two.</p>
<blockquote><p>Hard working professional seeking a challenging role in a reputed organisation where I can use my skills and grow.</p></blockquote>
<blockquote><p>Front end developer with 2 years in React. Rebuilt a checkout flow used by a retail client and reduced page load from 5 seconds to under 2. Looking for product teams that care about performance.</p></blockquote>
<p>The first could belong to anyone. The second can only belong to one person.</p>

<h2>Skills</h2>
<p>Group them so the eye can scan: Languages, Frameworks, Databases, Tools. List only what you can discuss for five minutes. Skip percentage bars and star ratings. "Java 80%" means nothing to a reader and invites an awkward question.</p>

<h2>Experience</h2>
<p>Newest first. For each role give title, company, dates with months, then three to five bullets. Each bullet should show an action and a result. If you worked at a service company on a client project, name the domain and your part in it. "Worked on a banking project" tells nobody what you did.</p>

<h2>Projects</h2>
<p>For freshers this section often matters more than anything else. Two or three projects, each with the problem, what you built, the tools and a link. For experienced candidates, include projects only when they add something your job history does not.</p>

<h2>Education and certifications</h2>
<p>Degree, institution, year, score if it helps you. School details can go once you have a couple of years of experience. List certifications that are relevant to the job in front of you, not every course you have joined.</p>

<h2>Length and layout</h2>
<ul>
<li>One page for freshers and early career. Two is fine with real experience to fill it.</li>
<li>One readable font, clear headings, generous spacing.</li>
<li>A text based PDF, unless the employer asks for another format.</li>
<li>A file name such as <em>Priya-Sharma-QA-Engineer.pdf</em>, not <em>resume-final-new-2.pdf</em>.</li>
</ul>

<h2>The last check</h2>
<p>Read it aloud once. Then give it to a friend for one minute, take it back, and ask what job you are applying for. If they hesitate, the top of the page needs more work. Finally, check every date and number. You will be asked about them, and an answer that does not match the page costs more trust than a modest claim ever would.</p>
`
  },
  {
    slug: "resume-bullet-points-that-show-results",
    title: "Resume Bullet Points: Turning Daily Duties Into Evidence",
    category: "Resume Writing",
    tags: ["Resume", "Bullet Points", "Examples"],
    focusKeyword: "resume bullet points",
    metaTitle: "Resume Bullet Points That Show Results, With Examples",
    excerpt: "\"Responsible for testing\" says nothing. A simple method for writing bullets that show what changed because you were there, even without big numbers.",
    content: `
<p>Open most resumes and you will find job descriptions copied into the experience section. "Responsible for maintaining the application." "Involved in testing activities." These lines describe the chair, not the person sitting in it.</p>

<h2>A simple pattern</h2>
<p>Write each bullet as <strong>what you did + on what + what changed</strong>. Start with a plain past tense verb: built, fixed, cut, moved, trained, automated.</p>

<h2>Before and after</h2>
<p><strong>Developer</strong></p>
<ul>
<li>Before: Worked on API development.</li>
<li>After: Built 12 REST endpoints for order tracking in Node.js, used by the web and Android apps.</li>
</ul>
<p><strong>Tester</strong></p>
<ul>
<li>Before: Responsible for regression testing.</li>
<li>After: Automated 60 regression cases in Selenium, bringing a two day manual cycle down to four hours.</li>
</ul>
<p><strong>Support engineer</strong></p>
<ul>
<li>Before: Handled customer tickets.</li>
<li>After: Resolved 25 to 30 tickets a day and wrote 15 help articles for the most repeated problems.</li>
</ul>
<p><strong>Fresher</strong></p>
<ul>
<li>Before: Made a library management system.</li>
<li>After: Built a library system in Django with issue, return and fine calculation, tested with 500 sample records.</li>
</ul>

<h2>"I do not have numbers"</h2>
<p>You usually have more than you think. Ask yourself:</p>
<ul>
<li>How many: users, screens, records, tickets, releases, team members?</li>
<li>How often: daily, weekly, every release?</li>
<li>How long did it take before, and how long after?</li>
<li>What stopped happening: repeated bugs, manual steps, complaints?</li>
</ul>
<p>An honest estimate is acceptable if you can explain how you arrived at it. An invented percentage is not. Interviewers like to ask "how did you measure that?", and a made up figure collapses at the first follow up.</p>

<p>Where no number exists, give scope or consequence: "Wrote the deployment checklist the team now follows for every release."</p>

<h2>Cut these openings</h2>
<ul>
<li>"Responsible for"</li>
<li>"Involved in"</li>
<li>"Helped with" (say what your part was)</li>
<li>"Various tasks related to"</li>
</ul>

<h2>How many bullets</h2>
<p>Four or five for your current role, two or three for older ones. Put the bullet closest to the target job first, even if it was not where you spent most of your time. The reader may never reach the fourth line.</p>

<h2>An exercise worth twenty minutes</h2>
<p>List every task from your last month at work or on your project. Circle the ones where something is better now than before. Write those as bullets using the pattern above. Drop the rest. A short page of evidence reads stronger than a long page of duties.</p>
`
  },
  {
    slug: "how-applicant-tracking-systems-read-your-resume",
    title: "ATS Without the Myths: How Screening Software Handles Your Resume",
    category: "ATS Optimization",
    tags: ["ATS", "Keywords", "Resume Format"],
    focusKeyword: "ATS resume",
    metaTitle: "How an ATS Reads Your Resume, Without the Myths",
    excerpt: "An applicant tracking system is mainly a database recruiters search. Make your resume easy to read and easy to find, and skip the tricks.",
    content: `
<p>An applicant tracking system, or ATS, is the software a company uses to collect and manage applications. It stores your details, lets recruiters search and filter, and records what happened to each candidate. Products differ a lot, and so does the way each company configures them. Anyone promising a trick that "beats every ATS" is selling certainty that does not exist.</p>

<h2>What commonly happens after you apply</h2>
<ul>
<li>The system extracts text from your file and tries to sort it into fields such as name, employer, dates and skills.</li>
<li>Screening questions may filter on basics like location, notice period or work authorisation.</li>
<li>A recruiter searches or sorts the applicants, often by skills and job title.</li>
<li>Some tools show a match score. How much weight it gets depends on the team.</li>
</ul>

<h2>Make the file easy to read</h2>
<ul>
<li>Use a text based file. If you cannot select the words in your PDF with a mouse, software may not read them either.</li>
<li>Use ordinary headings: Experience, Education, Skills, Projects.</li>
<li>Keep contact details in the body of the page rather than only in the header area.</li>
<li>Be careful with complex tables, text boxes and designs where columns can be read in the wrong order.</li>
<li>Do not put skills inside images, icons or charts.</li>
</ul>

<h2>Use the employer's words, truthfully</h2>
<p>Read the job description and mark the skills and responsibilities it repeats. Where you have that experience, use the same terms. If the posting says "REST APIs" and you wrote "web services", write both. If it asks for something you have never done, leave it out and apply on the strength of what you have.</p>
<p>Place keywords where they are proven. "Kubernetes" in a skills list is a claim. "Moved three services to Kubernetes and wrote the rollout steps" is evidence.</p>

<h2>Tricks that backfire</h2>
<ul>
<li>White text stuffed with keywords. It becomes visible the moment someone views the extracted text.</li>
<li>Pasting the job description into your resume.</li>
<li>Listing forty technologies so that every search finds you. The person who opens the file will notice.</li>
</ul>

<h2>A quick self test</h2>
<p>Open your PDF, select all, copy, and paste into a plain text editor. Check that your name and contact details are there, sections appear in a sensible order, dates sit with the right jobs and no words are broken into single letters. What you see is close to what many parsers begin with.</p>

<h2>About ATS scores</h2>
<p>A score from any checker, including ours, is an estimate of how well your resume matches one job description. It is useful for spotting a missing skill or a vague section. It is not a prediction of selection. Once the obvious gaps are fixed, spend your time on the quality of your examples rather than chasing the last few points.</p>
`
  },
  {
    slug: "how-recruiters-shortlist-candidates",
    title: "Inside the Selection Process: How Recruiters Actually Shortlist",
    category: "Job Search",
    tags: ["Recruiters", "Hiring Process", "Shortlisting"],
    focusKeyword: "how recruiters shortlist candidates",
    metaTitle: "How Recruiters Shortlist Candidates: The Process Explained",
    excerpt: "From the hiring manager's request to the offer letter: what happens at each stage, why applications stall and what you can do about it.",
    content: `
<p>Candidates see a job post and then silence. Behind it there is a process with its own pressures. Once you understand them, many confusing outcomes make sense.</p>

<h2>1. The requirement</h2>
<p>A team asks for a person. The recruiter receives a role description, a budget and a deadline. The written description is often a wish list. A few items are truly essential, the rest are welcome. You do not need every line, but you do need the core ones, which are usually listed first or repeated.</p>

<h2>2. Sourcing</h2>
<p>Applications arrive from job portals, the career page, referrals, agencies and direct searches. Referred candidates tend to get looked at sooner because someone has vouched for them. Searched candidates are found through titles, skills, location and recent profile activity.</p>

<h2>3. First screening</h2>
<p>This is where most people drop out. The recruiter looks for:</p>
<ul>
<li>a matching title or closely related work,</li>
<li>the essential skills, visibly used,</li>
<li>years of experience near the range,</li>
<li>location, notice period and salary fit,</li>
<li>dates that make sense.</li>
</ul>
<p>A strong candidate can be set aside only because the notice period is 90 days and the team needs someone in 30. That is not a judgement on your ability.</p>

<h2>4. The screening call</h2>
<p>Usually short. Expect questions on current role, reason for change, current and expected pay, notice period and availability. Keep your reason for leaving factual and forward looking. Have your numbers ready. Unclear answers here make the recruiter nervous about presenting you to the manager.</p>

<h2>5. Assessments and interviews</h2>
<p>Depending on the role: a coding test, a task, one or two technical rounds, a manager round and an HR discussion. Interviewers record feedback, and the next round often probes the doubt raised in the previous one.</p>

<h2>6. Decision and offer</h2>
<p>Selection is comparative. You may have done well and still lose to someone closer to the need. After selection come salary approval, offer, document and background verification. Do not resign on a verbal confirmation. Wait for the written offer and read it.</p>

<h2>Why you may hear nothing</h2>
<ul>
<li>The role was paused or filled internally.</li>
<li>Applications came in faster than they could be reviewed.</li>
<li>One essential requirement was missing or not visible.</li>
<li>Practical details such as notice period or budget did not fit.</li>
</ul>

<h2>What you can control</h2>
<ul>
<li>Apply early, when you can, to roles you match well.</li>
<li>Put the essential skills in the top half of page one.</li>
<li>State your notice period and location clearly.</li>
<li>Answer calls and messages promptly, and say honestly if you hold another offer.</li>
<li>Follow up once after the promised date, politely and briefly.</li>
</ul>
<blockquote><p>Hello Neha, I spoke with you on Tuesday about the backend role. You mentioned an update by Friday, so I wanted to check where it stands. I remain interested and can attend a round next week.</p></blockquote>
<p>That message is short, specific and easy to answer. Recruiters remember candidates who make their job simpler.</p>
`
  },
  {
    slug: "technical-interview-preparation-plan",
    title: "Technical Interview Preparation: A Four Week Plan",
    category: "Interview Tips",
    tags: ["Technical Interview", "Preparation", "IT Jobs"],
    focusKeyword: "technical interview preparation",
    metaTitle: "Technical Interview Preparation: A Four Week Plan",
    excerpt: "Four focused weeks covering fundamentals, problem solving, your own projects and mock rounds, plus what to say when you do not know an answer.",
    content: `
<p>Technical interviews reward two things: knowing your basics and thinking clearly in front of another person. Both improve with practice. Neither improves much by reading answer lists the night before.</p>

<h2>Week 1: Fundamentals of your role</h2>
<p>Take the job description and list the technologies it names. For each, write short answers to: what is it for, what problem does it solve, when would you not use it? Revise your main language, SQL joins and indexes, HTTP basics and Git. Mark weak spots honestly.</p>

<h2>Week 2: Problem solving</h2>
<p>Solve two or three problems a day on arrays, strings, hash maps, stacks and queues, searching and sorting. Quality matters more than count. After solving, explain the time and memory cost aloud. Redo any problem you needed help with after three days.</p>
<p>For testing, support or data roles, replace some of this with role tasks: test cases for a payment screen, a log to diagnose, a query on a sales table.</p>

<h2>Week 3: Your own work</h2>
<p>This is where offers are often won or lost. For each project on your resume, be ready to cover:</p>
<ul>
<li>what it does and who uses it,</li>
<li>your part as distinct from the team's,</li>
<li>one design decision and the option you rejected,</li>
<li>the hardest bug and how you found it,</li>
<li>what you would change today.</li>
</ul>
<p>If a technology is on your resume, expect a question about it. Remove anything you cannot defend.</p>

<h2>Week 4: Mock rounds</h2>
<p>Ask a friend or senior to interview you twice. Record one session. You will notice long silences, rushed explanations and filler words that you never hear while speaking.</p>

<h2>Inside the interview</h2>
<ul>
<li><strong>Clarify first.</strong> Ask about input size, edge cases and the expected output.</li>
<li><strong>Think aloud.</strong> A silent candidate gives the interviewer nothing to help with.</li>
<li><strong>Start simple.</strong> State the straightforward solution, then improve it.</li>
<li><strong>Test your answer.</strong> Walk through a normal case and an empty one before you say you are done.</li>
</ul>

<h2>When you do not know</h2>
<p>Do not bluff. Try this:</p>
<blockquote><p>I have not worked with that directly. I understand it solves a similar problem to message queues, which I have used. My guess would be that it handles retries like this, but I would confirm in the documentation.</p></blockquote>
<p>You have been honest, shown related knowledge and shown how you would find out. Most interviewers value that far more than a confident wrong answer.</p>

<h2>Practical details</h2>
<p>For online rounds, test the camera, microphone, internet and screen sharing the day before. Keep your resume and the job description open. Prepare two questions about the team, such as how code reaches production or what a new joiner is expected to deliver in the first three months.</p>
<p>After the interview, write down every question while you still remember it. That list is the best study material you will ever have.</p>
`
  },
  {
    slug: "hr-interview-questions-and-star-method",
    title: "HR Round Questions and How to Answer Them Without Sounding Rehearsed",
    category: "Interview Tips",
    tags: ["HR Interview", "STAR Method", "Behavioural Questions"],
    focusKeyword: "HR interview questions",
    metaTitle: "HR Interview Questions and Answers Using the STAR Method",
    excerpt: "Tell me about yourself, why are you leaving, your weakness, your expectations: what each question is really checking, with sample answers.",
    content: `
<p>The HR round is not a formality. It checks whether your story is consistent, whether you will fit the way the team works and whether the practical terms can be agreed. Memorised speeches sound memorised. Prepare points, not scripts.</p>

<h2>Tell me about yourself</h2>
<p>Use present, past, next, in about a minute.</p>
<blockquote><p>I am a QA engineer with two years on a logistics product, mainly API and regression testing. Before that I did my BCA and interned in support, which is where I learnt to write clear bug reports. I now want to move deeper into automation, and this role is built around it.</p></blockquote>
<p>Leave your family history and school marks unless asked.</p>

<h2>Why are you looking for a change?</h2>
<p>Talk about what you are moving towards: more ownership, a different stack, product work. Even if your manager was difficult, a complaint tells the interviewer how you may speak about them later.</p>

<h2>What is your weakness?</h2>
<p>Name a real, manageable one and what you are doing about it.</p>
<blockquote><p>I used to stay stuck on a problem too long before asking. I now give myself a time limit, then ask with notes on what I have already tried.</p></blockquote>
<p>"I am a perfectionist" has been heard too many times to be believed.</p>

<h2>Behavioural questions and STAR</h2>
<p>Questions that begin "Tell me about a time when" are asking for a real incident. Structure it as:</p>
<ul>
<li><strong>Situation:</strong> the context, in a sentence or two.</li>
<li><strong>Task:</strong> what you had to achieve.</li>
<li><strong>Action:</strong> what you personally did. Spend most of your time here.</li>
<li><strong>Result:</strong> what happened and what you learnt.</li>
</ul>
<p>Example, for a tight deadline: "A client release moved up by four days (situation). I had to finish regression on the payment module (task). I ranked cases by risk, automated the repetitive ones and told my lead which low risk screens would be checked after release (action). We shipped on the new date and no payment defect was reported. I now rank cases by risk at the start of every cycle (result)."</p>
<p>Prepare five stories: a conflict, a mistake, a deadline, something you learnt quickly and something you are proud of. Most behavioural questions can be answered from these.</p>

<h2>Where do you see yourself in five years?</h2>
<p>Show direction without claiming certainty: the skills you want to master and the kind of responsibility you would like to grow into.</p>

<h2>Expected salary</h2>
<p>Know your range before the call, based on the role, the city and your experience. Give a range you would accept at the lower end, and say you are open to discussing the full structure.</p>

<h2>Do you have any questions?</h2>
<p>Always. Ask what success looks like in the first six months, how performance is reviewed, or what the team would like to improve. Save detailed leave questions for the offer stage unless they decide whether you can join at all.</p>

<h2>One rule for the whole round</h2>
<p>Do not invent. Dates, designation and salary are often verified. An honest gap, explained calmly with what you did during it, is far safer than a covered one.</p>
`
  },
  {
    slug: "linkedin-and-naukri-profile-for-recruiter-search",
    title: "Your LinkedIn and Naukri Profile: How to Show Up When Recruiters Search",
    category: "LinkedIn",
    tags: ["LinkedIn", "Naukri", "Profile"],
    focusKeyword: "LinkedIn profile for recruiters",
    metaTitle: "LinkedIn and Naukri Profile Tips to Appear in Recruiter Search",
    excerpt: "Recruiters search by title, skill and location. Set up your headline, summary, skills and activity so the right people can find and contact you.",
    content: `
<p>A good profile works while you sleep. Recruiters type a role, a few skills and a city into a search box. Your job is to appear in those results and look worth a message.</p>

<h2>Headline</h2>
<p>Do not waste it on "Seeking opportunities" or only your current company name. Use role, main skills and one distinguishing fact.</p>
<blockquote><p>Java Backend Developer | Spring Boot, Microservices, AWS | 3 years in payments</p></blockquote>
<p>Freshers can write: "Computer Science Graduate 2026 | React and Node.js | Built a hostel complaint tracker".</p>

<h2>About section</h2>
<p>Write in the first person, four to six lines: what you do, what you have done that proves it, what you want next. End with how to reach you.</p>

<h2>Experience and projects</h2>
<p>Do not leave roles blank. Two or three result focused bullets under each is enough. Add project links, certificates that matter and a clear photograph where your face is visible.</p>

<h2>Skills</h2>
<p>Choose the ones that match the roles you want and put the strongest first. A profile claiming React, SAP, digital marketing and network security reads as unfocused.</p>

<h2>On Naukri and similar portals</h2>
<ul>
<li>Fill key skills, current location, preferred locations and notice period accurately.</li>
<li>Keep the resume headline specific.</li>
<li>Upload the latest resume and make sure it agrees with the profile.</li>
<li>Review and update the profile regularly while you are searching, since many recruiter filters favour recently active candidates.</li>
</ul>

<h2>Searching while employed</h2>
<p>Check visibility settings. Portals generally let you block certain companies from seeing your profile, and LinkedIn lets you signal openness to recruiters without a public banner. No setting is a perfect guarantee, so assume anything public can be seen.</p>

<h2>Messages that get answered</h2>
<blockquote><p>Hello Arjun, I saw your post for a React developer in Pune. I have two years with React and TypeScript and recently rebuilt a customer dashboard. My notice period is 30 days. May I share my resume?</p></blockquote>
<p>It names the role, shows fit and answers the first practical question. "Hi sir, any openings?" gives the other person work to do.</p>

<h2>A little activity</h2>
<p>You do not need daily posts. Share what you learnt from a bug, a short note about a project, or a useful comment on someone else's post once or twice a week. It gives a visitor something real to judge.</p>

<h2>Protect yourself</h2>
<p>Be wary of messages that ask for money, one time passwords, bank details or identity documents before any interview. Verify the recruiter and the opening through the company's official site.</p>
`
  },
  {
    slug: "salary-negotiation-guide-india",
    title: "Salary Negotiation in India: Reading the CTC and Asking for More",
    category: "Salary Negotiation",
    tags: ["Salary", "CTC", "Offer Letter"],
    focusKeyword: "salary negotiation India",
    metaTitle: "Salary Negotiation in India: Understand CTC and Ask Well",
    excerpt: "The biggest number on an offer is rarely what reaches your bank. How to read the structure, research a range and negotiate politely and firmly.",
    content: `
<p>Two offers with the same CTC can leave very different amounts in your account. Before negotiating, understand what you are negotiating.</p>

<h2>Read the structure</h2>
<ul>
<li><strong>Fixed pay:</strong> basic salary and regular allowances. Compare offers on this first.</li>
<li><strong>Variable pay:</strong> depends on your performance, the company's, or both. Ask what has been paid out in recent cycles.</li>
<li><strong>Retirement and statutory items:</strong> provident fund and gratuity may be counted inside CTC although you do not receive them as monthly cash.</li>
<li><strong>Benefits:</strong> insurance, meals, transport. Useful, but not salary.</li>
<li><strong>One time amounts:</strong> joining or retention bonuses, often with a condition to repay if you leave early.</li>
</ul>
<p>Ask for the full break-up and an estimate of monthly in hand pay. A reasonable employer will explain it.</p>

<h2>Research a range</h2>
<p>Look at salary information for the same role, city, experience and company type, and speak with people in your network. One figure from one website is not research. Decide three numbers in private: what you hope for, what you expect and the point below which you will decline.</p>

<h2>When asked for your expectation early</h2>
<blockquote><p>Based on the role and my experience, I am looking in the range of X to Y fixed. I would like to understand the responsibilities and full structure before settling on a figure.</p></blockquote>
<p>Put your real target inside the range, and be willing to accept the lower end.</p>

<h2>After the offer</h2>
<p>Thank them, show interest, then make one clear request with a reason.</p>
<blockquote><p>Thank you, I am keen to join. Considering my experience with cloud migration, which this role needs, I was hoping for a fixed component of Y. Is there room to move towards that?</p></blockquote>
<p>Then stop talking and let them respond.</p>

<h2>If the answer is no</h2>
<p>Ask about other items: a joining bonus, an earlier salary review written into the offer, a better title, relocation support, learning budget or work arrangement. Sometimes the band is fixed and these are not.</p>

<h2>Mistakes to avoid</h2>
<ul>
<li>Inventing a competing offer. It may be asked for, and the offer you have can be withdrawn.</li>
<li>Negotiating with personal expenses as the argument. Use the value of your work.</li>
<li>Reopening points already agreed, again and again.</li>
<li>Resigning before the written offer is in your hand.</li>
<li>Accepting and then disappearing. The industry is smaller than it looks.</li>
</ul>

<h2>Before you sign</h2>
<p>Check designation, location, fixed and variable amounts, notice period, probation terms, any bond or repayment clause and joining date. If something promised on a call is missing, ask for it in writing. A polite email today prevents a long argument later.</p>
`
  }
];
