'use client'

import { useState } from 'react'
import { useStudents } from '@/lib/hooks/useStudents'
import { LoadingSpinner } from '@/components/ui/loading'

export default function StudentsPage() {
  const { students, loading, error } = useStudents()
  const [searchTerm, setSearchTerm] = useState('')

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <LoadingSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          <strong>Error:</strong> {error}
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <header>
        <h1 className="text-3xl font-bold text-gray-900 mb-6">
          Students Management
        </h1>
      </header>

      <main>
        <div className="mb-6">
          <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-2">
            Search Students
          </label>
          <input
            id="search"
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <section aria-label="Students list">
          {filteredStudents.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No students found.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredStudents.map((student) => (
                <article
                  key={student.id}
                  className="bg-white p-6 rounded-lg shadow-md border border-gray-200"
                >
                  <header>
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">
                      {student.name}
                    </h2>
                  </header>
                  <div className="space-y-2">
                    <p className="text-gray-600">
                      <span className="font-medium">ID:</span> {student.studentId}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-medium">Email:</span> {student.email}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-medium">Status:</span>
                      <span
                        className={`ml-2 px-2 py-1 text-xs rounded-full ${
                          student.feesStatus === 'PAID'
                            ? 'bg-green-100 text-green-800'
                            : student.feesStatus === 'PENDING'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {student.feesStatus}
                      </span>
                    </p>
                  </div>
                  <footer className="mt-4">
                    <button
                      type="button"
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                      aria-label={`View details for ${student.name}`}
                    >
                      View Details
                    </button>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}