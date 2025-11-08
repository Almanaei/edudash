# Page snapshot

```yaml
- generic [ref=e9]:
  - generic [ref=e10]:
    - generic [ref=e11]:
      - img [ref=e15]
      - heading "EduAdmin Pro" [level=1] [ref=e18]
    - paragraph [ref=e19]: Educational Institute Management System
  - button "English" [ref=e21] [cursor=pointer]:
    - img
    - text: English
  - main "Sign In" [ref=e22]:
    - generic [ref=e24]:
      - generic [ref=e25]: Sign In
      - generic [ref=e26]: Enter your credentials to access the dashboard
    - generic [ref=e27]:
      - form "Sign In" [ref=e28]:
        - generic [ref=e29]:
          - generic [ref=e30]: Email
          - generic [ref=e31]:
            - img [ref=e33]
            - textbox "Email" [ref=e36]
        - generic [ref=e37]:
          - generic [ref=e38]: Password
          - generic [ref=e39]:
            - img [ref=e41]
            - textbox "Password" [ref=e44]
            - button "Show password" [ref=e45] [cursor=pointer]:
              - img [ref=e46] [cursor=pointer]
            - generic [ref=e49]: Click to show or hide password
        - button "Sign In" [disabled]
      - generic [ref=e50]:
        - paragraph [ref=e53]: Demo Credentials
        - generic [ref=e54]:
          - paragraph [ref=e55]: "Email: admin@eduadmin.com"
          - paragraph [ref=e56]: "Password: admin123"
```