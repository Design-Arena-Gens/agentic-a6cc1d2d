import { useState, useEffect } from 'react'
import { Phone, Users, History, PhoneCall, CheckCircle, XCircle, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

interface Contact {
  id: string
  name: string
  phone: string
  notes: string
  created_at: string
}

interface Call {
  id: string
  contact_name: string
  phone: string
  instruction: string
  status: string
  timestamp: string
  summary: string
  key_points: string[]
  next_steps: string[]
}

interface Config {
  twilio_configured: boolean
  openai_configured: boolean
  note: string
}

function App() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [calls, setCalls] = useState<Call[]>([])
  const [config, setConfig] = useState<Config | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [newContact, setNewContact] = useState({ name: '', phone: '', notes: '' })
  const [callRequest, setCallRequest] = useState({ contact_name: '', instruction: '', phone: '' })

  useEffect(() => {
    fetchContacts()
    fetchCalls()
    fetchConfig()
  }, [])

  const fetchContacts = async () => {
    try {
      const response = await fetch(`${API_URL}/contacts`)
      const data = await response.json()
      setContacts(data)
    } catch (err) {
      console.error('Failed to fetch contacts:', err)
    }
  }

  const fetchCalls = async () => {
    try {
      const response = await fetch(`${API_URL}/calls`)
      const data = await response.json()
      setCalls(data)
    } catch (err) {
      console.error('Failed to fetch calls:', err)
    }
  }

  const fetchConfig = async () => {
    try {
      const response = await fetch(`${API_URL}/config/check`)
      const data = await response.json()
      setConfig(data)
    } catch (err) {
      console.error('Failed to fetch config:', err)
    }
  }

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${API_URL}/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newContact)
      })

      if (!response.ok) throw new Error('Failed to add contact')

      setNewContact({ name: '', phone: '', notes: '' })
      await fetchContacts()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add contact')
    } finally {
      setLoading(false)
    }
  }

  const handleMakeCall = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${API_URL}/calls/make`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(callRequest)
      })

      if (!response.ok) throw new Error('Failed to initiate call')

      const data = await response.json()
      setCallRequest({ contact_name: '', instruction: '', phone: '' })
      await fetchCalls()
      
      if (data.status === 'simulated') {
        setError('Call simulated - Configure Twilio credentials for real calls')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to make call')
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />
      case 'calling':
      case 'initiated':
        return <Clock className="w-4 h-4 text-blue-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-500" />
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto p-6">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Phone className="w-10 h-10 text-indigo-600" />
            <h1 className="text-4xl font-bold text-gray-900">AI Phone Assistant</h1>
          </div>
          <p className="text-gray-600">Voice call automation agent with natural conversation capabilities</p>
        </div>

        {config && !config.twilio_configured && (
          <Alert className="mb-6 bg-yellow-50 border-yellow-200">
            <AlertTitle className="text-yellow-800">Configuration Notice</AlertTitle>
            <AlertDescription className="text-yellow-700">
              Twilio credentials not configured. Calls will be simulated. Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER to .env file for real calls.
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert className="mb-6 bg-red-50 border-red-200">
            <AlertTitle className="text-red-800">Error</AlertTitle>
            <AlertDescription className="text-red-700">{error}</AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="make-call" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto">
            <TabsTrigger value="make-call" className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4" />
              Make Call
            </TabsTrigger>
            <TabsTrigger value="contacts" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Contacts
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              Call History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="make-call">
            <Card>
              <CardHeader>
                <CardTitle>Initiate Phone Call</CardTitle>
                <CardDescription>
                  Enter the contact name and instruction for the AI assistant
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleMakeCall} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="contact_name">Contact Name</Label>
                    <Input
                      id="contact_name"
                      placeholder="Dr. Sharma"
                      value={callRequest.contact_name}
                      onChange={(e) => setCallRequest({ ...callRequest, contact_name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number (Optional)</Label>
                    <Input
                      id="phone"
                      placeholder="+1234567890"
                      value={callRequest.phone}
                      onChange={(e) => setCallRequest({ ...callRequest, phone: e.target.value })}
                    />
                    <p className="text-sm text-gray-500">Leave empty to use saved contact</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="instruction">Instruction</Label>
                    <Textarea
                      id="instruction"
                      placeholder="Reschedule my appointment to next Tuesday after 10 AM"
                      value={callRequest.instruction}
                      onChange={(e) => setCallRequest({ ...callRequest, instruction: e.target.value })}
                      rows={4}
                      required
                    />
                  </div>

                  <Button type="submit" disabled={loading} className="w-full">
                    <PhoneCall className="w-4 h-4 mr-2" />
                    {loading ? 'Initiating Call...' : 'Make Call'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="contacts">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Add New Contact</CardTitle>
                  <CardDescription>Save contact information for quick calling</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddContact} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        placeholder="John Doe"
                        value={newContact.name}
                        onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="contact_phone">Phone Number</Label>
                      <Input
                        id="contact_phone"
                        placeholder="+1234567890"
                        value={newContact.phone}
                        onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes</Label>
                      <Textarea
                        id="notes"
                        placeholder="Additional information..."
                        value={newContact.notes}
                        onChange={(e) => setNewContact({ ...newContact, notes: e.target.value })}
                        rows={3}
                      />
                    </div>

                    <Button type="submit" disabled={loading} className="w-full">
                      <Users className="w-4 h-4 mr-2" />
                      Add Contact
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Saved Contacts</CardTitle>
                  <CardDescription>{contacts.length} contacts saved</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {contacts.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">No contacts yet</p>
                    ) : (
                      contacts.map((contact) => (
                        <div key={contact.id} className="p-4 border rounded-lg bg-white">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-semibold text-gray-900">{contact.name}</h3>
                              <p className="text-sm text-gray-600">{contact.phone}</p>
                              {contact.notes && (
                                <p className="text-sm text-gray-500 mt-1">{contact.notes}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Call History</CardTitle>
                <CardDescription>{calls.length} calls made</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {calls.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No calls yet</p>
                  ) : (
                    calls.slice().reverse().map((call) => (
                      <div key={call.id} className="p-4 border rounded-lg bg-white">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(call.status)}
                            <div>
                              <h3 className="font-semibold text-gray-900">{call.contact_name}</h3>
                              <p className="text-sm text-gray-600">{call.phone}</p>
                            </div>
                          </div>
                          <span className="text-xs text-gray-500">
                            {new Date(call.timestamp).toLocaleString()}
                          </span>
                        </div>

                        <div className="mt-3 space-y-2">
                          <div>
                            <p className="text-sm font-medium text-gray-700">Instruction:</p>
                            <p className="text-sm text-gray-600">{call.instruction}</p>
                          </div>

                          {call.summary && (
                            <div>
                              <p className="text-sm font-medium text-gray-700">Summary:</p>
                              <p className="text-sm text-gray-600">{call.summary}</p>
                            </div>
                          )}

                          {call.key_points && call.key_points.length > 0 && (
                            <div>
                              <p className="text-sm font-medium text-gray-700">Key Points:</p>
                              <ul className="list-disc list-inside text-sm text-gray-600">
                                {call.key_points.map((point, idx) => (
                                  <li key={idx}>{point}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {call.next_steps && call.next_steps.length > 0 && (
                            <div>
                              <p className="text-sm font-medium text-gray-700">Next Steps:</p>
                              <ul className="list-disc list-inside text-sm text-gray-600">
                                {call.next_steps.map((step, idx) => (
                                  <li key={idx}>{step}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          <div className="pt-2">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              call.status === 'completed' ? 'bg-green-100 text-green-800' :
                              call.status === 'failed' ? 'bg-red-100 text-red-800' :
                              call.status === 'simulated' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {call.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default App
