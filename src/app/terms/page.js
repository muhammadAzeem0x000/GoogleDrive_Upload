export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 p-8 sm:p-12 font-sans relative overflow-hidden">
      {/* Background glow effects to match home page */}
      <div className="absolute top-1/4 right-1/4 w-80 h-80 bg-blue-600 rounded-full filter blur-[100px] opacity-10 pointer-events-none"></div>
      <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-indigo-500 rounded-full filter blur-[100px] opacity-10 pointer-events-none"></div>

      <div className="relative max-w-3xl mx-auto space-y-8 bg-slate-900/70 p-8 rounded-3xl border border-slate-800/80 backdrop-blur-xl shadow-2xl">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Terms of Service</h1>
          <p className="text-sm text-slate-500 mt-2">Last updated: {new Date().toLocaleDateString()}</p>
        </div>
        
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">1. Acceptance of Terms</h2>
          <p className="leading-relaxed">
            By accessing and using Drive Direct, you accept and agree to be bound by the terms and provision of this agreement.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">2. Description of Service</h2>
          <p className="leading-relaxed">
            Drive Direct provides a web interface to upload files directly to a designated Google Drive account. The service requires a security PIN to prevent unauthorized uploads.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">3. Acceptable Use</h2>
          <p className="leading-relaxed">
            You agree to use the service only for lawful purposes. You must not use the service to upload malicious files, malware, or any content that violates applicable laws or regulations.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">4. Limitation of Liability</h2>
          <p className="leading-relaxed">
            The service is provided "as is" without any warranty of any kind. We shall not be liable for any damages, data loss, or service interruptions arising out of the use or inability to use the service.
          </p>
        </section>

        <div className="pt-6 border-t border-slate-800/50 mt-8">
          <a href="/" className="text-blue-500 hover:text-blue-400 font-medium inline-flex items-center transition-colors group">
            <svg className="w-4 h-4 mr-2 transform group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Home
          </a>
        </div>
      </div>
    </div>
  );
}
