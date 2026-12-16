# Image Extractor Privacy Policy

Created: October 16, 2026

Updated: December 17, 2026

[日本語](PRIVACY.md)

Image Extractor (the “Extension”) lets you browse images from a web page and save the ones you choose. Individual downloads, ZIP downloads, and the file numbering option are available starting with version 1.2.0.

## Information handled and its purposes

The Extension obtains image URLs from the page on which you click the extension icon and uses them to display and filter images and save the images you choose. It uses the source page URL to resolve relative image URLs into absolute URLs. The image list stores the resulting image URLs. The Extension has no feature that separately saves source page URLs as browsing history.

Turning on Continuous collection in the viewer monitors element additions, attribute changes, and similar changes in the source page on which you clicked the icon. The Extension rechecks image URLs and adds them to the same list. Turning it off stops monitoring and additions. It is off by default. If you save it as on with Save settings, collection also starts in new lists opened by your next icon clicks. Collection continues through SPA URL changes that keep the same underlying document. It stops when the source page reloads, navigates to a different document, or closes, the last viewer tab for the list closes or navigates away, the list reaches its 1,500-image limit, or another stopping condition occurs.

The Extension also handles image dimensions, temporary identifiers needed to manage image lists (a random ID for each list, viewer and source tab IDs, the source document ID, associations between tabs and lists, and a delivery token), image counts, collection state and stop reasons, the display language, and saved list settings. These identifiers are used to manage list retention and deletion, identify the monitored page, and reject delayed deliveries. The display language is determined by your browser settings and your selection.

The Extension does not automatically collect images from pages you have not activated it on, or collect your entire browsing history.

## Storage and deletion

Image URLs and list management information are stored temporarily in the browser's session storage for the Extension. The Extension performs deletion when the last viewer tab displaying the list closes or navigates away. If temporary data remains because deletion fails, processing is interrupted, or a similar issue occurs, it is cleared when the browser exits and restarts.

Image dimensions, the current view, and image selections are temporary. Save settings does not keep a list of selected images.

The Extension remembers your language choice. When you click Save settings, it also remembers the applied minimum width and height, whether to hide SVG and GIF images, and the Continuous collection and Number files options. These preferences are stored in the browser’s local extension storage (`chrome.storage.local`) across restarts. They contain no image or source page URLs. You can change and save them again. If collection stops automatically, the saved preference stays the same. Uninstalling the Extension removes its stored data.

Chrome manages its cache, browsing history, and download history separately from the Extension’s temporary data. The Extension does not search or delete these histories. Downloaded images and ZIP files remain on your device after you close the viewer or uninstall the Extension. You can delete them from the folder where you saved them.

## Downloads and optional permissions

The Extension requests a download only when you click a download button. You can extract and view images without granting either of these optional permissions.

- **Individual and ZIP downloads** use Chrome’s permission to manage downloads (`downloads`) to start saving a file. For an individual image, the Extension passes the image URL to Chrome.
- **ZIP downloads** also request access to the HTTP and HTTPS hosts of the selected images so the Extension can fetch those images again. Chrome may describe this as permission to read and change data. This permission covers all paths on the same host using the same scheme. The Extension uses it to retrieve the selected images. It does not edit pages on those sites.

If you deny a request, that download does not proceed. You can try again later. Grants remain available for future downloads after you close the viewer. You can manage site access in Chrome’s extension settings.

The Extension creates the ZIP in your browser. It uses image URLs and formats to generate file names and can number them in list order. The archive contains only images successfully retrieved. If all requests fail, no ZIP is saved. Images are never uploaded to an external service to create the ZIP.

## Network requests when viewing or downloading images

Viewing or saving externally hosted images sends requests to their hosts. These may differ from the site you are viewing. Redirects can send requests to other sites, even if the Extension has no access permission for the destination.

The destination receives the requested image URL, your IP address, and other request details. Images and URLs can contain personal information or temporary access tokens. HTTP connections are unencrypted.

When fetching images for a ZIP, the Extension asks Chrome to include cookies for the destination where permitted. For viewing and both types of download, whether cookies are sent depends on Chrome’s settings and the destination’s cookie rules. The Extension does not directly read or record cookie values.

## Transmission to the developer and use of information

The Extension has no feature that sends the information it obtains to the developer's server, and includes no usage analytics or advertising system. Information is used to extract, view, and save images and to manage the necessary settings and image lists. It is not sold or used for personalized advertising, credit assessment, or lending decisions.

We commit to following the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies#protecting-user-privacy), including its Limited Use requirements, when handling user data.

## Optional support through Ko-fi

Clicking the support button opens the [Ko-fi page](https://ko-fi.com/F8U228LZP5) in a separate tab. Displaying the button alone does not contact Ko-fi, and the Extension does not send extracted image URLs or list management information to the support page. Features are available regardless of whether you contribute.

After you open the support page, the terms and privacy policies of Ko-fi and the payment service apply. Information provided to the developer in connection with a contribution is also governed by those services' policies. The Extension does not obtain card details or payment authentication information within the Extension.

## Contact

For questions about data handling, contact the project through [GitHub Issues](https://github.com/n-i-practice/chrome-extension-image-extractor/issues).

A GitHub account is required to post. Issues are public, so do not include personal information, credentials, or private page URLs or images.

## Policy changes

If data handling changes, this policy will be updated. The changes and the updated date will be reflected on the published policy page.
