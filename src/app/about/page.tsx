import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'About Us' }

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">About ZlataShop</h1>
        <p className="text-lg text-gray-500 max-w-2xl mx-auto">
          A curated marketplace built on a passion for quality products and an obsession with great shopping experiences.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        {[
          { icon: '🛒', title: '10,000+ Products', desc: 'A hand-picked catalog across electronics, fashion, home, and more.' },
          { icon: '🌍', title: 'Ships Worldwide', desc: 'Fast, reliable delivery to over 50 countries with tracking at every step.' },
          { icon: '♻️', title: 'Sustainable', desc: 'We partner with eco-conscious brands and offset every delivery.' },
        ].map((item) => (
          <div key={item.title} className="card p-6 text-center">
            <div className="text-3xl mb-3">{item.icon}</div>
            <h3 className="font-semibold text-gray-900 mb-1">{item.title}</h3>
            <p className="text-sm text-gray-500">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="prose prose-gray max-w-none">
        <p className="text-gray-600 leading-relaxed mb-4">
          ZlataShop was founded with one simple goal: make finding and buying great products as effortless as possible. We combine a carefully curated catalog with AI-powered tools so our team can keep the selection fresh and accurate.
        </p>
        <p className="text-gray-600 leading-relaxed">
          Every product in our catalog has been reviewed by our editorial team. If you have suggestions, feedback, or just want to say hi, head over to our Contact page.
        </p>
      </div>
    </div>
  )
}
