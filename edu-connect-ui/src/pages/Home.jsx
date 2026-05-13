import React from 'react';

const Home = () => {
  return (
    <div className="max-w-[1280px] mx-auto p-gutter md:p-xl w-full">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-md mb-xl">
        <div>
          <h1 className="font-h1 text-h1 text-on-surface mb-xs flex items-center gap-3">
            Home Feed
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">Stay updated with your classes, teachers, and peers.</p>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
        {/* Center Column: Quick Post & Feed */}
        <div className="lg:col-span-2 flex flex-col gap-lg">
          {/* Quick Post Box */}
          <div className="bg-surface-container-lowest rounded-xl p-lg shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] border border-surface-container-highest/50">
            <div className="flex gap-md">
              <img alt="User profile" className="w-10 h-10 rounded-full object-cover border border-surface-container" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB7PGd1QTKnXux3JswCu4Lq-x7O_M5ECVI_wxUCe5Z5ZWyFhM8wqHFbTxJB15mtb1IiXbnQ40D9rQTm8RcOymY2yRAthC9sHsIPx5t7Nb5s6mQSzbi4W2Aq-809s2_Zz_IrT305bd7jf82vnq9xYWyAXbYXibXIPI6fsZAMiA-xzNqznSxYWxjwPGqL_HOsq_WjkuZowtSbmECjxzsCXC_7JQc41wxUabIszxhI7QXTd05b_dhzVt8WplE4fFhz-FtgilP5VvXghrY" />
              <div className="flex-1">
                <textarea className="w-full bg-surface-container-low border-none rounded-lg p-3 font-body-md text-on-surface placeholder-on-surface-variant resize-none focus:ring-1 focus:ring-primary outline-none" placeholder="Share an update, ask a question..." rows={3}></textarea>
                <div className="flex items-center justify-between mt-3 border-t border-surface-container-high pt-3">
                  <div className="flex items-center gap-2">
                    <button className="text-on-surface-variant hover:text-primary transition-colors p-2 rounded-full hover:bg-surface-container">
                      <span className="material-symbols-outlined">attach_file</span>
                    </button>
                    <button className="text-on-surface-variant hover:text-primary transition-colors p-2 rounded-full hover:bg-surface-container">
                      <span className="material-symbols-outlined">image</span>
                    </button>
                  </div>
                  <button className="bg-primary text-on-primary px-6 py-2 rounded-lg font-label-md hover:bg-primary-fixed-variant transition-colors shadow-sm">Post</button>
                </div>
              </div>
            </div>
          </div>

          {/* Post Feed */}
          {/* Post 1 */}
          <div className="bg-surface-container-lowest rounded-xl p-lg shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] border border-surface-container-highest/50">
            <div className="flex items-center justify-between mb-md">
              <div className="flex items-center gap-3">
                <img alt="Teacher profile" className="w-10 h-10 rounded-full object-cover border border-surface-container" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCz9jv4w5R2pE21jUnhuDcEPKJKVlrbkHcFwfCd3Ty-Q9AdHHeQEXOCO8dZtm1LLgJCnRPvH7kiucPno5Qx3sR8nJLHEAMVR3_5nopeZHUkGdpQiP5QZOZbMt-Y_4xum1JJA5nHht4D63OKdZb_d2k7YOamjpsVuuAtCKaztLTp1h5b6X_c6ApdXHneEUFtH0x7i70l-ik-n5YUvfW9YYcBx8nAKZi3AXi6MK0sA4cOxHm-knXfw2wMKgJvgJxrIgprdLLXLeJnGFk" />
                <div>
                  <p className="font-label-md text-on-surface">Dr. Sarah Jenkins</p>
                  <p className="font-label-sm text-on-surface-variant">Teacher • Art Dept • 2h ago</p>
                </div>
              </div>
              <button className="text-on-surface-variant hover:text-primary transition-colors p-1">
                <span className="material-symbols-outlined">more_horiz</span>
              </button>
            </div>
            <p className="font-body-md text-on-surface mb-md">Reminder: Your final projects for Modern Art History are due next Friday. Don't forget to submit your portfolios through the assignment portal. Here are some examples of past excellent submissions.</p>
            <div className="rounded-lg overflow-hidden border border-surface-container-high mb-md">
              <img alt="Art examples" className="w-full h-48 object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAToiX5-u7HSFHElr5cthh1aSTUnhrwmmZWXThbQv7JNZDgn8lticyf2lGQuRWNz2TyvtOcy99qhbZIJspdTzScLcDB-jJp0OvNROGC_scftV6NKXjbxxDHGC2I4sd6belz2DHBy-ez-TIoWDe-2Pj0E9MmQ99ZkTyb49m2-BeGX_QTLVDfrLaJowxgnrgBscvYTQGVt1sM9mODP1LM0ETTzNO7VWFex7SaFaDOlI-AvfdSpirw8V13JO8QOQjt-ZaAQF9r4Z7rIlg" />
            </div>
            <div className="flex items-center gap-4 pt-3 border-t border-surface-container-high text-on-surface-variant">
              <button className="flex items-center gap-2 hover:text-primary transition-colors font-label-md">
                <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 0" }}>favorite</span> 24
              </button>
              <button className="flex items-center gap-2 hover:text-primary transition-colors font-label-md">
                <span className="material-symbols-outlined text-lg">chat_bubble</span> 5 Comments
              </button>
            </div>
          </div>

          {/* Post 2 */}
          <div className="bg-surface-container-lowest rounded-xl p-lg shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] border border-surface-container-highest/50">
            <div className="flex items-center justify-between mb-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-bold">
                  MC
                </div>
                <div>
                  <p className="font-label-md text-on-surface">Prof. Michael Chang</p>
                  <p className="font-label-sm text-on-surface-variant">Teacher • Economics • 4h ago</p>
                </div>
              </div>
              <button className="text-on-surface-variant hover:text-primary transition-colors p-1">
                <span className="material-symbols-outlined">more_horiz</span>
              </button>
            </div>
            <p className="font-body-md text-on-surface mb-md">The study guide for the upcoming mid-term is now available in the Documents section. We will be holding a review session during tomorrow's live class.</p>
            <div className="flex items-center gap-4 pt-3 border-t border-surface-container-high text-on-surface-variant">
              <button className="flex items-center gap-2 hover:text-primary transition-colors font-label-md">
                <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 0" }}>favorite</span> 42
              </button>
              <button className="flex items-center gap-2 hover:text-primary transition-colors font-label-md">
                <span className="material-symbols-outlined text-lg">chat_bubble</span> 12 Comments
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Contacts Sidebar */}
        <div className="flex flex-col gap-lg">
          <div className="bg-surface-container-lowest rounded-xl p-lg shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] border border-surface-container-highest/50 flex flex-col h-full sticky top-24">
            <h2 className="font-h3 text-h3 text-on-surface mb-md flex items-center gap-2">
              <span className="material-symbols-outlined">contacts</span> Contacts
            </h2>
            
            {/* Teachers */}
            <div className="mb-6">
              <h3 className="font-label-sm text-outline uppercase tracking-wider mb-3">Teachers</h3>
              <ul className="flex flex-col gap-3">
                <li className="flex items-center justify-between group cursor-pointer hover:bg-surface-container-low p-1.5 -mx-1.5 rounded-lg transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img alt="Teacher" className="w-8 h-8 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCz9jv4w5R2pE21jUnhuDcEPKJKVlrbkHcFwfCd3Ty-Q9AdHHeQEXOCO8dZtm1LLgJCnRPvH7kiucPno5Qx3sR8nJLHEAMVR3_5nopeZHUkGdpQiP5QZOZbMt-Y_4xum1JJA5nHht4D63OKdZb_d2k7YOamjpsVuuAtCKaztLTp1h5b6X_c6ApdXHneEUFtH0x7i70l-ik-n5YUvfW9YYcBx8nAKZi3AXi6MK0sA4cOxHm-knXfw2wMKgJvgJxrIgprdLLXLeJnGFk" />
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white"></span>
                    </div>
                    <span className="font-label-md text-on-surface">Dr. Sarah Jenkins</span>
                  </div>
                  <span className="material-symbols-outlined text-outline-variant group-hover:text-primary text-sm opacity-0 group-hover:opacity-100 transition-all">chat</span>
                </li>
                <li className="flex items-center justify-between group cursor-pointer hover:bg-surface-container-low p-1.5 -mx-1.5 rounded-lg transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-bold text-xs">MC</div>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-slate-300 rounded-full border-2 border-white"></span>
                    </div>
                    <span className="font-label-md text-on-surface">Prof. Michael Chang</span>
                  </div>
                  <span className="material-symbols-outlined text-outline-variant group-hover:text-primary text-sm opacity-0 group-hover:opacity-100 transition-all">chat</span>
                </li>
              </ul>
            </div>

            {/* Students */}
            <div className="mb-6">
              <h3 className="font-label-sm text-outline uppercase tracking-wider mb-3">Students</h3>
              <ul className="flex flex-col gap-3">
                <li className="flex items-center justify-between group cursor-pointer hover:bg-surface-container-low p-1.5 -mx-1.5 rounded-lg transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-bold text-xs">JD</div>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white"></span>
                    </div>
                    <span className="font-label-md text-on-surface">John Doe</span>
                  </div>
                  <span className="material-symbols-outlined text-outline-variant group-hover:text-primary text-sm opacity-0 group-hover:opacity-100 transition-all">chat</span>
                </li>
                <li className="flex items-center justify-between group cursor-pointer hover:bg-surface-container-low p-1.5 -mx-1.5 rounded-lg transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-8 h-8 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center font-bold text-xs">ES</div>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white"></span>
                    </div>
                    <span className="font-label-md text-on-surface">Emma Smith</span>
                  </div>
                  <span className="material-symbols-outlined text-outline-variant group-hover:text-primary text-sm opacity-0 group-hover:opacity-100 transition-all">chat</span>
                </li>
              </ul>
            </div>

            {/* Parents */}
            <div>
              <h3 className="font-label-sm text-outline uppercase tracking-wider mb-3">Parents</h3>
              <ul className="flex flex-col gap-3">
                <li className="flex items-center justify-between group cursor-pointer hover:bg-surface-container-low p-1.5 -mx-1.5 rounded-lg transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-8 h-8 rounded-full bg-surface-variant text-on-surface-variant flex items-center justify-center font-bold text-xs">MR</div>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-slate-300 rounded-full border-2 border-white"></span>
                    </div>
                    <span className="font-label-md text-on-surface">Mary Richards</span>
                  </div>
                  <span className="material-symbols-outlined text-outline-variant group-hover:text-primary text-sm opacity-0 group-hover:opacity-100 transition-all">chat</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
