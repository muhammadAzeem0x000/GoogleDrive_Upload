export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 p-8 sm:p-12 font-sans relative overflow-hidden">
      {/* Background glow effects to match home page */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-blue-600 rounded-full filter blur-[100px] opacity-10 pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-500 rounded-full filter blur-[100px] opacity-10 pointer-events-none"></div>

      <div className="relative max-w-3xl mx-auto space-y-8 bg-slate-900/70 p-8 rounded-3xl border border-slate-800/80 backdrop-blur-xl shadow-2xl">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Privacy Policy</h1>
          <p className="text-sm text-slate-500 mt-2">Last updated: {new Date().toLocaleDateString()}</p>
        </div>
        
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">1. Information We Collect</h2>
          <p className="leading-relaxed">
            Drive Direct ("we", "our", or "us") only collects the files you explicitly choose to upload through our interface. We do not collect personal information, browsing history, or any other background data from your device.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">2. How We Use Your Information</h2>
          <p className="leading-relaxed">
            The files you select are uploaded directly to a designated Google Drive account. We do not store, retain, or analyze your files on any of our own servers. The transmission happens securely between your browser and Google's servers.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">3. Google API Services User Data Policy</h2>
          <p className="leading-relaxed">
            Drive Direct's use and transfer to any other app of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300 hover:underline transition-colors">Google API Services User Data Policy</a>, including the Limited Use requirements.
          </p>
          <p className="leading-relaxed mt-2">
            Specifically, when you authenticate and grant Drive Direct access to your Google Drive, we only use this access to perform the file uploads you request. We do not use your data for advertising, nor do we sell it to third parties.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">4. Contact Us</h2>
          <p className="leading-relaxed">
            If you have any questions or concerns about this Privacy Policy, please contact the administrator of this deployment.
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
