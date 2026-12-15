import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Contact Us' }

export default function ContactPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">Get in Touch</h1>
        <p className="text-gray-500">We typically respond within 24 hours.</p>
      </div>

      <div className="card p-8">
        <form className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input type="text" className="input-field" placeholder="Jane" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input type="text" className="input-field" placeholder="Doe" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" className="input-field" placeholder="jane@example.com" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
            <input type="text" className="input-field" placeholder="How can we help?" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
            <textarea rows={5} className="input-field resize-none" placeholder="Tell us more…" />
          </div>
          <button type="submit" className="btn-primary w-full py-2.5">Send Message</button>
        </form>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        {[
          { icon: '📧', label: 'Email', value: 'hello@zlatashop.com' },
          { icon: '📞', label: 'Phone', value: '+1 (555) 123-4567' },
          { icon: '🕐', label: 'Hours', value: 'Mon–Fri, 9am–6pm EST' },
        ].map((item) => (
          <div key={item.label} className="card p-4">
            <div className="text-2xl mb-1">{item.icon}</div>
            <p className="text-xs text-gray-500 font-medium">{item.label}</p>
            <p className="text-sm text-gray-800 font-medium mt-0.5">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
