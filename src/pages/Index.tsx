import { FormEvent, useState } from "react";
import { ArrowDownToLine, ArrowRight, BookOpen, Check, Clipboard, ExternalLink, FileText, LoaderCircle, Mail, Moon, Search, Sparkles, Sun } from "lucide-react";

type Work = { id: string; title: string; publication_year?: number; authorships?: { author?: { display_name?: string } }[]; primary_location?: { landing_page_url?: string | null; pdf_url?: string | null; source?: { display_name?: string } | null }; doi?: string | null; cited_by_count?: number };
type CrossrefWork = { DOI?: string; title?: string[]; author?: { given?: string; family?: string }[]; published?: { "date-parts"?: number[][] }; "published-print"?: { "date-parts"?: number[][] }; "published-online"?: { "date-parts"?: number[][] }; "container-title"?: string[]; link?: { URL: string; "content-type"?: string }[]; "is-referenced-by-count"?: number; URL?: string };
type CrossrefResponse = { message: { items: CrossrefWork[]; "total-results": number } };
const api = "https://api.crossref.org/works";

function citation(work: Work) {
  const authors = work.authorships?.map(item => item.author?.display_name).filter(Boolean) ?? [];
  const authorText = authors.length > 3 ? `${authors.slice(0, 3).join(", ")}, et al.` : authors.join(", ");
  const link = work.doi ? `https://doi.org/${work.doi.replace("https://doi.org/", "")}` : work.primary_location?.landing_page_url ?? "";
  return `${authorText || "Unknown author"}${work.publication_year ? ` (${work.publication_year})` : ""}. ${work.title}. ${work.primary_location?.source?.display_name ?? ""}.${link ? ` ${link}` : ""}`;
}

export default function Index() {
  const [theme, setTheme] = useState(() => localStorage.getItem("news-researchpaper-theme") === "midnight" ? "midnight" : "paper");
  const [query, setQuery] = useState("");
  const [input, setInput] = useState("");
  const [results, setResults] = useState<Work[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [feedbackEmail, setFeedbackEmail] = useState("");
  const search = async (term: string) => {
    if (!term.trim()) return;
    setInput(term);
    setQuery(term);
    setLoading(true);
    setError("");
    try {
      const url = new URL(api);
      url.searchParams.set("query", term.trim());
      url.searchParams.set("rows", "10");
      url.searchParams.set("sort", "relevance");
      url.searchParams.set("select", "DOI,title,author,published,published-print,published-online,container-title,link,is-referenced-by-count,URL");
      url.searchParams.set("mailto", "news.cs22@gmail.com");
      const response = await fetch(url);
      if (!response.ok) throw new Error(`The scholarly search service returned ${response.status}. Please try again shortly.`);
      const data: CrossrefResponse = await response.json();
      const works = data.message.items.map((item, index): Work => {
        const doi = item.DOI;
        const pdfUrl = item.link?.find(link => link["content-type"]?.toLowerCase().includes("pdf"))?.URL ?? null;
        const date = item.published?.["date-parts"]?.[0]?.[0] ?? item["published-print"]?.["date-parts"]?.[0]?.[0] ?? item["published-online"]?.["date-parts"]?.[0]?.[0];
        return {
          id: doi ?? `${item.title?.[0] ?? "work"}-${index}`,
          title: item.title?.[0] ?? "Untitled research work",
          publication_year: date,
          authorships: item.author?.map(author => ({ author: { display_name: [author.given, author.family].filter(Boolean).join(" ") } })),
          primary_location: { landing_page_url: doi ? `https://doi.org/${doi}` : item.URL ?? null, pdf_url: pdfUrl, source: { display_name: item["container-title"]?.[0] } },
          doi: doi ?? null,
          cited_by_count: item["is-referenced-by-count"] ?? 0,
        };
      });
      setResults(works);
      setTotal(data.message["total-results"] ?? 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setResults([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void search(input); };
  const sendFeedback = (event: FormEvent) => {
    event.preventDefault();
    const subject = encodeURIComponent("news_researchpaper feedback");
    const body = encodeURIComponent(`Suggestion:\n${feedback}\n\nVisitor email: ${feedbackEmail}`);
    window.location.href = `mailto:news.cs22@gmail.com?subject=${subject}&body=${body}`;
  };
  const copy = async (work: Work) => { await navigator.clipboard.writeText(citation(work)); setCopied(work.id); window.setTimeout(() => setCopied(null), 1800); };

  return <main data-theme={theme} className="min-h-screen bg-[#fbfaf7] text-[#202b3b]">
    <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
      <a href="#top" className="flex items-center gap-2.5" aria-label="news_researchpaper home"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3157d5] text-white"><BookOpen size={19}/></span><span className="text-xl font-bold tracking-tight">news_researchpaper<span className="text-[#3157d5]">.</span></span></a>
      <div className="hidden items-center gap-2 rounded-full border border-[#e7e6e0] bg-white px-3.5 py-2 text-xs font-medium text-[#687386] sm:flex"><span className="h-2 w-2 rounded-full bg-[#5eaa8b]"/> Searching scholarly works</div>
      <div className="flex items-center gap-2"><label htmlFor="theme-picker" className="sr-only">Choose appearance</label><span className="hidden text-sm text-[#778293] sm:inline">{theme === "paper" ? <Sun size={16}/> : <Moon size={16}/>}</span><select id="theme-picker" value={theme} onChange={event=>{const next=event.target.value;setTheme(next);localStorage.setItem("news-researchpaper-theme",next)}} className="max-w-[110px] rounded-xl border border-[#e7e6e0] bg-white px-2.5 py-2 text-xs font-semibold text-[#425066] outline-none focus:border-[#3157d5] sm:max-w-none"><option value="paper">Paper theme</option><option value="midnight">Midnight</option></select><a href="https://www.crossref.org" target="_blank" rel="noreferrer" className="hidden text-sm font-semibold text-[#526074] hover:text-[#3157d5] sm:block">About Crossref <ArrowRight className="ml-1 inline" size={14}/></a></div>
    </header>
    <section id="top" className="relative mx-auto max-w-7xl overflow-hidden px-5 pb-10 pt-12 md:px-10 md:pb-14 md:pt-20">
      <BookOpen aria-hidden="true" className="hero-watermark pointer-events-none absolute right-8 top-16 hidden h-72 w-72 text-[#3157d5] opacity-[0.045] md:block" strokeWidth={1.1} />
      <div className="relative z-10 max-w-3xl"><div className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#edf1ff] px-3.5 py-2 text-xs font-bold uppercase tracking-[.12em] text-[#3157d5]"><Sparkles size={14}/> Re-Search Beyond Reach</div><h1 className="font-serif text-5xl font-medium leading-[1.06] tracking-[-.045em] text-[#202b3b] md:text-7xl">Find the research.<br/><span className="text-[#3157d5]">Be the research</span></h1><p className="mt-5 max-w-xl text-base leading-7 text-[#667184] md:text-lg">Search published scholarly works. Get the citation, follow the source, and find publisher PDF links when available.</p></div>
      <form onSubmit={submit} className="mt-9 flex max-w-3xl flex-col gap-2 rounded-[20px] border border-[#e5e4de] bg-white p-2 shadow-[0_12px_38px_rgba(32,43,59,.07)] sm:flex-row sm:items-center"><Search className="ml-3 hidden shrink-0 text-[#8a94a3] sm:block" size={20}/><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Try “urban heat and public health”…" aria-label="Search research papers" className="min-w-0 flex-1 bg-transparent px-3 py-3 text-[15px] outline-none placeholder:text-[#9ba3af] sm:px-1"/><button disabled={loading} className="flex items-center justify-center gap-2 rounded-[14px] bg-[#3157d5] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#2445b8] disabled:opacity-70">{loading?<LoaderCircle className="animate-spin" size={17}/>:<Search size={17}/>} Search papers</button></form>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#778293]"><span className="mr-1 font-semibold">Popular searches</span>{["climate change adaptation","large language models in education","microplastics health effects"].map(term=><button key={term} onClick={()=>{setInput(term);void search(term)}} className="rounded-full border border-[#e7e6e0] bg-white px-3 py-1.5 transition hover:border-[#3157d5] hover:text-[#3157d5]">{term}</button>)}</div>
      <a href="https://betasg.inflibnet.ac.in/" target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#d9dfed] bg-white px-4 py-3 text-sm font-bold text-[#3157d5] transition hover:border-[#3157d5] hover:bg-[#f6f8ff]">Search separately on INFLIBNET <ExternalLink size={15}/></a>
    </section>
    <section className="mx-auto max-w-7xl px-5 pb-20 md:px-10">
      {error&&<div role="alert" className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {loading&&<div className="flex items-center gap-3 rounded-2xl border border-[#e9e7e0] bg-white p-8 text-sm text-[#667184]"><LoaderCircle className="animate-spin text-[#3157d5]"/>Searching scholarly indexes…</div>}
      {!loading&&!query&&<div className="grid gap-8 rounded-[28px] bg-[#f0f2f6] p-7 md:grid-cols-[1fr_auto] md:items-center md:p-10"><div className="max-w-xl"><span className="text-xs font-bold uppercase tracking-[.14em] text-[#3157d5]">A better starting point</span><h2 className="mt-3 font-serif text-3xl leading-tight tracking-tight md:text-4xl">Good research deserves<br className="hidden md:block"/> a clear path forward.</h2><p className="mt-3 max-w-lg text-sm leading-6 text-[#667184]">Search by topic, phrase, or question. Find citations and publisher links to scholarly papers.</p><div className="mt-6 flex flex-wrap gap-5 text-xs font-semibold text-[#4c5a6d]"><span className="flex items-center gap-2"><Check size={15} className="text-[#428c72]"/>Trusted scholarly records</span><span className="flex items-center gap-2"><Check size={15} className="text-[#428c72]"/>Citations ready to copy</span></div></div><div className="relative hidden h-44 w-52 items-center justify-center md:flex"><div className="absolute left-6 top-5 h-28 w-24 rotate-[-12deg] rounded-2xl border border-[#dde1ec] bg-white shadow-sm"/><div className="absolute right-5 top-7 h-28 w-24 rotate-[10deg] rounded-2xl border border-[#dde1ec] bg-white shadow-sm"/><div className="relative flex h-24 w-24 items-center justify-center rounded-[26px] bg-[#3157d5] text-white shadow-xl shadow-[#3157d5]/20"><Search size={37}/><span className="absolute -right-1 -top-1 h-4 w-4 rounded-full border-[3px] border-[#f0f2f6] bg-[#78b9a1]"/></div></div></div>}
      {!loading&&query&&<><div className="mb-5 flex flex-col justify-between gap-1 border-b border-[#e6e4de] pb-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.12em] text-[#3157d5]">Search results</p><h2 className="mt-1 text-xl font-bold">“{query}”</h2></div><p className="text-sm text-[#778293]">{total.toLocaleString()} works found · sorted by relevance</p></div>
        {results.length===0?<div className="rounded-2xl border border-[#e7e6e0] bg-white p-8 text-center"><FileText className="mx-auto text-[#9ba3af]"/><p className="mt-3 font-semibold">No papers found for this search.</p><p className="mt-1 text-sm text-[#778293]">Try a broader keyword or a different phrase.</p></div>:<div className="space-y-3">{results.map((work,index)=>{const pdf=work.primary_location?.pdf_url;const landing=work.doi?`https://doi.org/${work.doi.replace("https://doi.org/","")}`:work.primary_location?.landing_page_url;const authors=work.authorships?.map(a=>a.author?.display_name).filter(Boolean)??[];return <article key={work.id} className="rounded-[20px] border border-[#e9e7e0] bg-white p-5 transition hover:border-[#c8d2f5] hover:shadow-[0_8px_24px_rgba(32,43,59,.05)] md:p-6"><div className="flex flex-col gap-4 sm:flex-row"><div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f1f3f8] text-sm font-bold text-[#687386] sm:flex">{String(index+1).padStart(2,"0")}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[.08em] text-[#778293]"><span>{work.publication_year??"Year unknown"}</span><span className="h-1 w-1 rounded-full bg-[#a5adba]"/><span>{work.primary_location?.source?.display_name??"Research publication"}</span>{work.cited_by_count!==undefined&&<><span className="h-1 w-1 rounded-full bg-[#a5adba]"/><span>{work.cited_by_count.toLocaleString()} citations</span></>}</div><h3 className="mt-2 font-serif text-xl font-semibold leading-snug tracking-[-.015em] text-[#202b3b] md:text-[22px]">{work.title}</h3><p className="mt-2 line-clamp-1 text-sm text-[#667184]">{authors.slice(0,4).join(", ")}{authors.length>4?" et al.":""}</p><div className="mt-4 flex flex-wrap gap-2"><button onClick={()=>void copy(work)} className="inline-flex items-center gap-2 rounded-xl border border-[#e4e5eb] px-3 py-2 text-xs font-bold text-[#425066] transition hover:border-[#3157d5] hover:text-[#3157d5]">{copied===work.id?<Check size={14}/>:<Clipboard size={14}/>} {copied===work.id?"Copied citation":"Copy citation"}</button>{landing&&<a href={landing} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-[#e4e5eb] px-3 py-2 text-xs font-bold text-[#425066] transition hover:border-[#3157d5] hover:text-[#3157d5]">Citation link <ExternalLink size={13}/></a>}{pdf?<a href={pdf} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-[#e9f4ef] px-3 py-2 text-xs font-bold text-[#287252] transition hover:bg-[#d9ede4]"><ArrowDownToLine size={14}/> Open PDF</a>:<span className="inline-flex items-center gap-2 rounded-xl bg-[#f3f3f0] px-3 py-2 text-xs font-semibold text-[#778293]">PDF link not listed by publisher</span>}</div></div></div></article>})}</div>}
      </>}
    </section>
    <section className="mx-auto max-w-7xl px-5 pb-12 md:px-10">
      <div className="grid gap-8 rounded-[28px] border border-[#e7e6e0] bg-white p-6 md:grid-cols-[.8fr_1.2fr] md:p-9">
        <div className="max-w-sm">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf1ff] text-[#3157d5]"><Mail size={19}/></span>
          <h2 className="mt-4 font-serif text-3xl tracking-tight">How can we improve our services?</h2>
          <p className="mt-3 text-sm leading-6 text-[#667184]">Share an idea or tell us what would make your research journey better. Your email app will open with your message ready to send.</p>
        </div>
        <form onSubmit={sendFeedback} className="space-y-3">
          <label className="block text-sm font-semibold text-[#425066]" htmlFor="feedback-message">Your suggestion</label>
          <textarea id="feedback-message" required value={feedback} onChange={event=>setFeedback(event.target.value)} placeholder="I’d love to see…" rows={4} className="w-full resize-y rounded-2xl border border-[#e5e4de] bg-[#fbfaf7] px-4 py-3 text-sm outline-none transition placeholder:text-[#9ba3af] focus:border-[#3157d5] focus:ring-2 focus:ring-[#3157d5]/10"/>
          <label className="block text-sm font-semibold text-[#425066]" htmlFor="feedback-email">Your email</label>
          <input id="feedback-email" type="email" required value={feedbackEmail} onChange={event=>setFeedbackEmail(event.target.value)} placeholder="you@example.com" className="w-full rounded-2xl border border-[#e5e4de] bg-[#fbfaf7] px-4 py-3 text-sm outline-none transition placeholder:text-[#9ba3af] focus:border-[#3157d5] focus:ring-2 focus:ring-[#3157d5]/10"/>
          <button type="submit" className="inline-flex items-center gap-2 rounded-[14px] bg-[#3157d5] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#2445b8]">Continue to email <ArrowRight size={16}/></button>
          <p className="text-xs leading-5 text-[#778293]">Your message is not sent automatically. Your email app opens a draft addressed to news.cs22@gmail.com; review and send it there.</p>
        </form>
      </div>
    </section>
    <footer className="border-t border-[#e9e7e0] px-5 py-6 text-center text-xs text-[#778293]">Research records powered by <a className="font-semibold text-[#3157d5] hover:underline" href="https://www.crossref.org" target="_blank" rel="noreferrer">Crossref</a>. PDF access depends on each work’s publisher links.</footer>
  </main>;
}
