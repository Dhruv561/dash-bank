// Fake data so the pages render before the real data layer exists. Removed in S08.
export const mockUser: User = {
  $id: "mock-user",
  userId: "mock-user",
  email: "demo@example.com",
  firstName: "Demo",
  lastName: "User",
  dwollaCustomerUrl: "",
  dwollaCustomerId: "",
  address1: "",
  city: "",
  state: "",
  postalCode: "",
  dateOfBirth: "",
  ssn: "",
};

const mockBank = (id: string): Bank & Account => ({
  $id: id,
  id,
  bankId: id,
  accountId: id,
  appwriteItemId: id,
  institutionId: "",
  sharableId: "",
  userId: mockUser.userId,
  accessToken: "",
  fundingSourceUrl: "",
  name: "",
  officialName: "",
  mask: "1234",
  type: "depository",
  subtype: "checking",
  availableBalance: 125.4,
  currentBalance: 125.4,
});

export const mockBanks = [mockBank("mock-bank-1"), mockBank("mock-bank-2")];
