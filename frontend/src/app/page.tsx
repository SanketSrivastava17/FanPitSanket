import Link from "next/link";
import { Search, MapPin, Users, Star, ArrowRight } from "lucide-react";
import Navigation from "../components/Navigation";

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />

      {/* Hero Section */}
      <section className="relative bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Find Your Perfect
              <span className="text-blue-500 block">Space</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
              Discover and book amazing spaces for meetings, events, coworking, and more.
              From intimate meeting rooms to grand event venues.
            </p>

            {/* Search Bar */}
            <div className="max-w-2xl mx-auto mb-8">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search for spaces, locations, or amenities..."
                  className="w-full pl-12 pr-4 py-4 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <button className="absolute right-2 top-2 bottom-2 px-6 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors">
                  Search
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/spaces"
                className="px-8 py-4 bg-blue-500 text-white text-lg font-medium rounded-lg hover:bg-blue-600 transition-colors"
              >
                Browse Spaces
              </Link>
              <Link
                href="/auth/register"
                className="px-8 py-4 border border-gray-300 text-gray-700 text-lg font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                List Your Space
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose Spaces by Fanpit?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              We make finding and booking spaces simple, secure, and seamless.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-lg shadow-sm text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Search className="w-8 h-8 text-blue-500" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Easy Discovery</h3>
              <p className="text-gray-600">
                Find the perfect space with our advanced search and filtering options.
                Browse by location, capacity, amenities, and more.
              </p>
            </div>

            <div className="bg-white p-8 rounded-lg shadow-sm text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Users className="w-8 h-8 text-green-500" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Verified Spaces</h3>
              <p className="text-gray-600">
                All spaces are verified and quality-checked. Read reviews from real users
                and see detailed photos before booking.
              </p>
            </div>

            <div className="bg-white p-8 rounded-lg shadow-sm text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Star className="w-8 h-8 text-purple-500" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Instant Booking</h3>
              <p className="text-gray-600">
                Book spaces instantly with secure payments. Get confirmation immediately
                and manage your bookings from your dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Locations */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Popular Locations
            </h2>
            <p className="text-xl text-gray-600">
              Discover spaces in these trending cities
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {['Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad'].map((city) => (
              <Link
                key={city}
                href={`/spaces?city=${city}`}
                className="group relative h-32 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg overflow-hidden hover:shadow-lg transition-all"
              >
                <div className="absolute inset-0 bg-black bg-opacity-20 group-hover:bg-opacity-10 transition-all" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="w-6 h-6 text-white mx-auto mb-2" />
                    <span className="text-white font-semibold">{city}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-blue-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Find Your Space?
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Join thousands of users who have found their perfect spaces through Fanpit.
            Start your search today!
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/spaces"
              className="inline-flex items-center px-8 py-4 bg-white text-blue-500 text-lg font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              Start Exploring
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
            <Link
              href="/auth/register?role=brand_owner"
              className="px-8 py-4 border-2 border-white text-white text-lg font-medium rounded-lg hover:bg-white hover:text-blue-500 transition-colors"
            >
              List Your Space
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">F</span>
                </div>
                <span className="font-bold text-xl">Spaces by Fanpit</span>
              </div>
              <p className="text-gray-400">
                Connecting people with perfect spaces for every occasion.
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-4">For Guests</h3>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/spaces" className="hover:text-white">Browse Spaces</Link></li>
                <li><Link href="/auth/register" className="hover:text-white">Sign Up</Link></li>
                <li><Link href="/help" className="hover:text-white">Help Center</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">For Hosts</h3>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/auth/register?role=brand_owner" className="hover:text-white">List Your Space</Link></li>
                <li><Link href="/host-guide" className="hover:text-white">Host Guide</Link></li>
                <li><Link href="/host-support" className="hover:text-white">Host Support</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Company</h3>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/about" className="hover:text-white">About Us</Link></li>
                <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
                <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 Spaces by Fanpit. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
