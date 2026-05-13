import React from 'react';

const UserProfile = () => {
  return (
    <div className="flex-1 p-4 md:p-xl max-w-container-max mx-auto w-full flex flex-col gap-xl">
      {/* Hero Section */}
      <div className="relative h-64 md:h-80 w-full overflow-hidden rounded-t-xl -mx-4 md:-mx-xl px-4 md:px-xl">
        <div className="absolute inset-0">
          <img alt="Cover Photo" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCLxSh2j8LsIgCtw6OoHiryASadjWwQUVVJEETfrBS8Lodqxtw-uQ5cIhrahoEX_LkOl643tbAhM6Op79vHd7YCASCXijjDvt8bjocqHukHFRaJKrR41Etx36JFjVWUeEyaOVvB40Rwq0V6-N1U19KHFoCOz2JHB0kX5DwACnTKzq0YpsdybU_04EkNwB7f-2dVT8n0P0_kduvFjNerldvhr7um85BZkHO_EAxDJ7pIuPeqpBv1XHnTAUIZLzQGGPgcRm8pCbz3o8Q" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/20"></div>
        </div>
      </div>

      {/* Profile Info Card */}
      <div className="relative -mt-20 bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg flex flex-col md:flex-row gap-lg items-center md:items-start text-center md:text-left z-10">
        {/* Avatar */}
        <div className="relative -mt-16 md:-mt-24 shrink-0">
          <img alt="User profile" className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-surface-container-lowest shadow-md object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAkr6t5k1O7CPYsWAQ1Oq0vpqDi-PM5_WYEnzDnFkJWN_MVEMfIpJAkNDJ4l-uZ4k8rUT08_nAujXYXi5i3wgCyYwIRjf_yQ2dDTAc6OnqCcBxAF0n4pfQUBX-Y5-8niDvdCH57MNCSnRJzKpWQv9IPnizelkcK4SiOAeOsOdbH8KYTk4-Gr6_wNE8-cXYcU3rnBBi2TJtN8TIKVdn8AmtB0ho3iWX01U-YxJCAFaDnaj2c7Etm0nz4D8Uoe5ftCxF-3MtG8abseuA" />
          <button className="absolute bottom-2 right-2 bg-primary text-on-primary p-2 rounded-full shadow-md hover:bg-primary-container transition-colors">
            <span className="material-symbols-outlined text-sm">photo_camera</span>
          </button>
        </div>
        
        {/* Bio & Stats */}
        <div className="flex-1 flex flex-col gap-4 w-full">
          <div className="flex flex-col md:flex-row justify-between items-center md:items-start gap-4">
            <div>
              <h1 className="font-h2 text-h2 text-on-surface">Sarah Jenkins</h1>
              <p className="font-body-md text-body-md text-on-surface-variant mt-1">Computer Science Senior • UI/UX Enthusiast • Coffee Dependent</p>
              <div className="flex items-center gap-2 mt-2 text-on-surface-variant justify-center md:justify-start">
                <span className="material-symbols-outlined text-sm">location_on</span>
                <span className="font-label-md text-label-md">University of Technology</span>
              </div>
            </div>
            <button className="bg-primary text-on-primary px-6 py-2 rounded-lg font-label-md text-label-md hover:shadow-md transition-shadow flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">edit</span>
              Edit Profile
            </button>
          </div>
          
          <div className="flex gap-8 justify-center md:justify-start mt-4 pt-4 border-t border-surface-variant w-full">
            <div className="text-center">
              <p className="font-h3 text-h3 text-on-surface">142</p>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Posts</p>
            </div>
            <div className="text-center">
              <p className="font-h3 text-h3 text-on-surface">8.5k</p>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Followers</p>
            </div>
            <div className="text-center">
              <p className="font-h3 text-h3 text-on-surface">34</p>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Documents</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-lg border-b border-surface-variant flex gap-6 px-4">
        <button className="pb-3 border-b-2 border-primary font-label-md text-label-md text-primary px-2">Documents</button>
        <button className="pb-3 border-b-2 border-transparent font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-2 transition-colors">Posts</button>
        <button className="pb-3 border-b-2 border-transparent font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-2 transition-colors">Activity</button>
      </div>

      {/* Content Grid (Documents) */}
      <div className="mt-lg grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Document Card 1 */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-md hover:shadow-md transition-shadow group cursor-pointer">
          <div className="h-32 bg-surface-container rounded-lg mb-4 flex items-center justify-center overflow-hidden">
            <span className="material-symbols-outlined text-4xl text-primary">picture_as_pdf</span>
          </div>
          <h3 className="font-label-md text-label-md text-on-surface mb-1 truncate">Advanced Data Structures Midterm Review</h3>
          <p className="font-label-sm text-label-sm text-on-surface-variant mb-4">PDF • 2.4 MB</p>
          <div className="flex justify-between items-center">
            <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2 py-1 rounded">CS301</span>
            <button className="text-primary hover:text-primary-container p-1 rounded-full group-hover:bg-surface-container transition-colors">
              <span className="material-symbols-outlined text-sm">download</span>
            </button>
          </div>
        </div>

        {/* Document Card 2 */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-md hover:shadow-md transition-shadow group cursor-pointer">
          <div className="h-32 bg-surface-container rounded-lg mb-4 flex items-center justify-center overflow-hidden">
            <span className="material-symbols-outlined text-4xl text-secondary">description</span>
          </div>
          <h3 className="font-label-md text-label-md text-on-surface mb-1 truncate">UX Research Methods Notes</h3>
          <p className="font-label-sm text-label-sm text-on-surface-variant mb-4">DOCX • 1.1 MB</p>
          <div className="flex justify-between items-center">
            <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2 py-1 rounded">DES205</span>
            <button className="text-primary hover:text-primary-container p-1 rounded-full group-hover:bg-surface-container transition-colors">
              <span className="material-symbols-outlined text-sm">download</span>
            </button>
          </div>
        </div>

        {/* Document Card 3 */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-md hover:shadow-md transition-shadow group cursor-pointer">
          <div className="h-32 bg-surface-container rounded-lg mb-4 flex items-center justify-center overflow-hidden relative">
            <img alt="Data visualization preview" className="w-full h-full object-cover opacity-50" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBpJt2C4ohhNAcwfwyP-DGI1hCMmR0NWR_BDKQd936Q7I4jmnp8n-Z7Inq_F3_FmkgNK44HmsNw3FTOcLi1NoBuGh8CbwUxIDE7-Y2QvTqCpTxlcqEB3dgQlBRmUGfzx1Am2vuqrIxIfbNR75ycI50RnznbCF_qNjrglU1ZSWmPRfMxMaFwhHJ0sgdlRc__36nj9mO52v1CoYDG_x6z5EeduYQYHQIoljeBpOP79DPNZtZR-YayFqLd1Q8rCzG7SING-d8oFDgKH80" />
            <span className="material-symbols-outlined text-4xl text-tertiary absolute">insert_chart</span>
          </div>
          <h3 className="font-label-md text-label-md text-on-surface mb-1 truncate">Machine Learning Project Dataset</h3>
          <p className="font-label-sm text-label-sm text-on-surface-variant mb-4">CSV • 15.2 MB</p>
          <div className="flex justify-between items-center">
            <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2 py-1 rounded">CS450</span>
            <button className="text-primary hover:text-primary-container p-1 rounded-full group-hover:bg-surface-container transition-colors">
              <span className="material-symbols-outlined text-sm">download</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
