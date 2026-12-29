/* Every fact below is copied from TouqeerAbbas_TechnicalCV.pdf (the source of truth).
   The phone number is deliberately left out of the public site. */
window.CV = {
  name: "Touqeer Abbas",
  title: "AI/ML Engineer",
  tagline: "Applied R&D \u2192 Production \u00b7 LLMs \u00b7 RAG \u00b7 NLP \u00b7 Agentic AI",
  location: "Islamabad, Pakistan",
  summary: "AI/ML Engineer with 5+ years of Python and 4+ years taking LLM, RAG and NLP systems from research prototype into production. I run the full cycle myself: literature review and baseline reproduction, controlled experiments with ablations, then the engineering to deploy and monitor the result.",
  stats: [
    ["5+", "years of Python"],
    ["4+", "years LLM \u00b7 RAG \u00b7 NLP"],
    ["5", "production AI systems live"],
    ["IEEE", "published \u00b7 FIT 2025"]
  ],
  contact: [
    { k: "Email", v: "abbastouqeer399@gmail.com", href: "mailto:abbastouqeer399@gmail.com" },
    { k: "LinkedIn", v: "linkedin.com/in/touqeer-abbas399", href: "https://www.linkedin.com/in/touqeer-abbas399" },
    { k: "GitHub", v: "github.com/Abbastouqi", href: "https://github.com/Abbastouqi" },
    { k: "Hugging Face", v: "huggingface.co/abbasNoway", href: "https://huggingface.co/abbasNoway" },
    { k: "YouTube", v: "youtube.com/@TheTechKiClass", href: "https://www.youtube.com/@TheTechKiClass" }
  ],
  education: [
    { degree: "MPhil in Computer Science", focus: "NLP & Deep Learning", school: "Quaid-i-Azam University", place: "Islamabad", when: "Sep 2022 \u2013 Aug 2025",
      note: "Thesis: \u201cUrdu Language Modeling and Deep Learning-based Text Understanding\u201d (2025)" },
    { degree: "BS in Computer Science", focus: "", school: "University of Engineering & Technology (UET)", place: "Peshawar", when: "Sep 2018 \u2013 Aug 2022", note: "" }
  ],
  experience: [
    { role: "ML Engineer (Contract) \u00b7 Python Developer", org: "Welltime Ltd \u00b7 Uvocorp", where: "Peshawar \u00b7 Remote (USA)", when: "Sep 2020 \u2013 Jun 2022",
      points: ["NLP pipelines for sentiment analysis and multi-label classification of healthcare text, with monitoring and automated retraining triggers.",
               "Production Python/ML for US clients, cutting inference latency 40%."] },
    { role: "AI Developer", org: "PTCL \u00b7 ITSM Division", where: "Islamabad", when: "Aug 2022 \u2013 Dec 2024",
      points: ["Transformer-based pipelines for ITSM ticket classification, intelligent routing and sentiment analysis at national scale, cutting manual triage time.",
               "Deployed models into the production ITSM stack with monitoring and periodic retraining against live ticket distributions."] },
    { role: "AI Research & Development Engineer", org: "Quaid-i-Azam University", where: "Research Lab / Incubation Centre, Islamabad", when: "2024 \u2013 2026",
      points: ["Led an end-to-end NLP research programme on Urdu \u2014 dataset, model design, evaluation, publication and a deployed public demo.",
               "Built a multi-label emoji set from a 1.14M-tweet Urdu corpus with 2,114 distinct labels.",
               "Fine-tuned RoBERTa ceiling 55% \u2192 SSEP semantic retrieval 72% (+17 points).",
               "Published at IEEE FIT 2025; shipped the model as a live Hugging Face Space."] },
    { role: "AI Engineer", org: "Riphah International University \u00b7 SAP Department", where: "Islamabad", when: "Mar 2026 \u2013 Present",
      points: ["Built and shipped five production AI systems now live on university domains.",
               "End-to-end RAG: semantic chunking, hybrid BM25 + dense retrieval, cross-encoder reranking, citation-grounded answers over FastAPI.",
               "Stateful multi-agent workflows in LangGraph with supervisor/worker topologies and human approval gates.",
               "Self-hosted LLaMA, Mistral and Gemma via Ollama behind custom inference APIs, keeping institutional data on university servers."] }
  ],
  live: [
    { name: "EVA \u2014 AI Voice Assistant", url: "eva.riphah.edu.pk", what: "Bilingual English/Urdu voice assistant for education, healthcare and property queries in real time.", icon: "wave" },
    { name: "Riphah University Chatbot", url: "riphah.edu.pk", what: "RAG chatbot on a live public website.", icon: "chat" },
    { name: "Riphah Properties Assistant", url: "riphahproperties.com", what: "RAG chatbot on a live public website.", icon: "home" },
    { name: "Riphah AI Agents Platform", url: "agents.riphah.edu.pk", what: "Multi-agent platform.", icon: "nodes" },
    { name: "MIST", url: "mist.riphah.edu.pk", what: "AI web application.", icon: "window" },
    { name: "Urdu Emoji Predictor", url: "Hugging Face Space", what: "Public Space serving the SSEP model from the IEEE FIT 2025 paper.", icon: "emoji" }
  ],
  skills: [
    { group: "LLMs & GenAI", items: ["RAG", "Hybrid retrieval", "Reranking", "Citation grounding", "LangChain", "LangGraph", "Function calling", "Structured output", "Guardrails", "OpenAI", "Claude", "LLaMA", "Mistral", "Gemma"] },
    { group: "Optimisation", items: ["LoRA", "QLoRA", "PEFT", "4-bit / 8-bit quantization", "bitsandbytes", "Distillation", "Inference profiling", "Edge deployment"] },
    { group: "ML & NLP", items: ["PyTorch", "TensorFlow", "HF Transformers", "BERT", "RoBERTa", "DistilBERT", "NER", "Sentiment analysis", "Sentence embeddings", "Whisper STT", "Coqui TTS"] },
    { group: "Retrieval", items: ["FAISS", "ChromaDB", "Pinecone", "Elasticsearch", "BM25", "TF-IDF", "KNN", "Semantic search", "Hybrid search"] },
    { group: "Experimentation", items: ["Ablation design", "Baseline reproduction", "Error analysis", "Threshold tuning", "Latency profiling", "Reproducible environments"] },
    { group: "Backend & MLOps", items: ["Python", "FastAPI", "Flask", "Django", "WebSockets", "Docker", "Kubernetes", "AWS", "MLflow", "CI/CD", "Git", "Linux", "MCP servers", "Playwright"] }
  ],
  projects: [
    { id: "voice", name: "Real-time Voice AI Agent", sub: "online & offline",
      text: "Whisper STT + Coqui TTS over WebSocket streaming with ~200 ms end-to-end latency. The offline build runs fully on 8 GB RAM hardware.",
      tags: ["Whisper", "Coqui TTS", "WebSocket", "FastAPI", "React"], metric: "~200 ms" },
    { id: "llm", name: "Urdu\u2013English Bilingual LLM", sub: "open model",
      text: "Mistral-7B fine-tuned with 4-bit QLoRA/PEFT on an Urdu corpus and released openly on Hugging Face Hub.",
      tags: ["Mistral-7B", "QLoRA", "PEFT", "Hugging Face Hub"], metric: "4-bit" },
    { id: "mcp", name: "MCP-integrated Urdu Assistant", sub: "Model Context Protocol",
      text: "Built on Anthropic's Model Context Protocol with full Urdu STT/TTS, Dockerised with monitoring dashboards.",
      tags: ["MCP", "Urdu STT/TTS", "Docker", "Monitoring"], metric: "MCP" },
    { id: "legal", name: "Legal Precedent Retrieval", sub: "Supreme Court judgments",
      text: "TF-IDF and BM25 ranking tuned for long, citation-dense legal text with iterative relevance feedback; judgment segmentation and citation normalisation.",
      tags: ["TF-IDF", "BM25", "Elasticsearch", "Flask"], metric: "BM25" },
    { id: "rag", name: "RAG Assistant + Full MLOps", sub: "production pipeline",
      text: "LangChain + FAISS at sub-100 ms vector search, CI/CD on AWS, drift detection and scheduled reindexing.",
      tags: ["LangChain", "FAISS", "AWS", "CI/CD", "Drift detection"], metric: "<100 ms" },
    { id: "health", name: "Healthcare Triage Assistant", sub: "clinical NLP",
      text: "Medical NER, intent classification and urgency detection.",
      tags: ["Medical NER", "Intent classification", "Urgency detection"], metric: "NER" }
  ],
  research: {
    paper: { venue: "IEEE FIT 2025", title: "Multi-label Emoji Prediction on an Urdu Twitter Dataset using Deep Learning",
             authors: "T. Abbas, M. A. Aziz, K. Saleem, F. Tuz Zuhra", doi: "10.1109/FIT67061.2025.11333609" },
    numbers: [["1.14M", "Urdu tweets"], ["2,114", "emoji labels"], ["55%", "fine-tuned RoBERTa"], ["72%", "SSEP retrieval (+17)"]],
    more: [
      ["Under review \u00b7 ACM TALLIP", "Large-Scale Multi-Label Classification for Urdu Social Media Text using Transformer Encoders and Asymmetric Loss"],
      ["eRisk 2026 (CLEF)", "Participant \u2014 transformer models for early risk detection in user-generated text"],
      ["MPhil thesis (2025)", "Urdu Language Modeling and Deep Learning-based Text Understanding"]
    ]
  }
};

/* Stops along the road, in driving order. */
window.STOPS = [
  { id: "intro", kind: "intro", label: "Intro", title: "Touqeer Abbas" },
  { id: "edu", kind: "edu", label: "Education", title: "Education" },
  { id: "exp", kind: "exp", label: "Experience", title: "Experience" },
  { id: "live", kind: "live", label: "Live Systems", title: "Live Production Systems" },
  { id: "skills", kind: "skills", label: "Skills", title: "Technical Skills" },
  { id: "p-voice", kind: "project", pid: "voice", label: "Voice Agent", title: "Real-time Voice AI Agent" },
  { id: "p-llm", kind: "project", pid: "llm", label: "Bilingual LLM", title: "Urdu\u2013English Bilingual LLM" },
  { id: "p-mcp", kind: "project", pid: "mcp", label: "MCP Assistant", title: "MCP-integrated Urdu Assistant" },
  { id: "p-legal", kind: "project", pid: "legal", label: "Legal Retrieval", title: "Legal Precedent Retrieval" },
  { id: "p-rag", kind: "project", pid: "rag", label: "RAG + MLOps", title: "RAG Assistant + Full MLOps" },
  { id: "p-health", kind: "project", pid: "health", label: "Health Triage", title: "Healthcare Triage Assistant" },
  { id: "research", kind: "research", label: "Research", title: "Research & Publications" },
  { id: "contact", kind: "contact", label: "Contact", title: "Let\u2019s Build Something" }
];
